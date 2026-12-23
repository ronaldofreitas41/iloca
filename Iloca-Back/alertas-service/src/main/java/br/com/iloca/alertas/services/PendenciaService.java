package br.com.iloca.alertas.services;

import br.com.iloca.shared.security.FuncaoPlano;
import br.com.iloca.alertas.clients.CadastrosClient;
import br.com.iloca.alertas.clients.ComercialClient;
import br.com.iloca.alertas.clients.FinanceiroClient;
import br.com.iloca.alertas.clients.OperacaoClient;
import br.com.iloca.alertas.common.pendencia.PendenciaAcaoRequestDTO;
import br.com.iloca.alertas.common.pendencia.PendenciasDTO;
import br.com.iloca.alertas.common.pendencia.PendenciasDTO.Revisao;
import br.com.iloca.alertas.common.pendenciamanual.PendenciaManual;
import br.com.iloca.alertas.repositories.PendenciaManualRepository;
import br.com.iloca.shared.crud.Ok;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Acao;
import br.com.iloca.shared.security.BlocosPendencias;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import br.com.iloca.shared.util.Hoje;
import io.micronaut.http.HttpStatus;
import io.micronaut.transaction.annotation.Transactional;
import jakarta.inject.Singleton;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.function.Supplier;

/**
 * Painel Gestão à vista: junta as pendências manuais (deste serviço) com as fatias dos outros serviços,
 * consultadas em paralelo com o token do usuário. Se um serviço estiver fora do ar, só o bloco dele fica vazio.
 */
@Singleton
public class PendenciaService {

    private static final Logger LOG = LoggerFactory.getLogger(PendenciaService.class);
    private static final ExecutorService EXECUTOR = Executors.newVirtualThreadPerTaskExecutor();

    private final PendenciaManualRepository manuais;
    private final CadastrosClient cadastros;
    private final OperacaoClient operacao;
    private final ComercialClient comercial;
    private final FinanceiroClient financeiro;
    private final Auditor auditor;

    public PendenciaService(PendenciaManualRepository manuais, CadastrosClient cadastros, OperacaoClient operacao,
                            ComercialClient comercial, FinanceiroClient financeiro, Auditor auditor) {
        this.manuais = manuais;
        this.cadastros = cadastros;
        this.operacao = operacao;
        this.comercial = comercial;
        this.financeiro = financeiro;
        this.auditor = auditor;
    }

    public PendenciasDTO consultar(Sessao s, String authorization) {
        Long tenant = s.exigir("pendencias", Acao.VER);
        boolean verContratos = s.pode("contratos", Acao.VER);
        boolean verFrota = s.pode("frota", Acao.VER);
        boolean verSeguro = s.pode("seguro", Acao.VER);
        boolean verPneus = s.pode("pneus", Acao.VER);
        boolean verRevisao = s.pode("acomp_revisao", Acao.VER) && BlocosPendencias.liberado(s, "revisoes");
        boolean verAjudas = (s.pode("ajudas_motoristas", Acao.VER) || s.pode("corretores", Acao.VER)) && BlocosPendencias.liberado(s, "ajudas");
        boolean verMedicoes = s.pode("medicoes", Acao.VER) && s.temFuncao(FuncaoPlano.CONTRATOS) && BlocosPendencias.liberado(s, "medicoes");

        boolean verOs = s.pode("manutencao", Acao.VER) && BlocosPendencias.liberado(s, "os");

        CompletableFuture<List<PendenciasDTO.OsAberta>> os = buscar("OS em aberto", verOs, List.of(), () -> operacao.osAbertas(authorization));
        CompletableFuture<List<PendenciasDTO.Contrato>> contratos = buscar("contratos", verContratos, List.of(), () -> comercial.contratos(authorization));
        CompletableFuture<List<FinanceiroClient.AjudaPendente>> ajudas = buscar("ajudas", verAjudas, List.<FinanceiroClient.AjudaPendente>of(), () -> financeiro.ajudas(authorization));
        CompletableFuture<List<PendenciasDTO.Documento>> documentos = buscar("documentos", verFrota, List.of(), () -> cadastros.documentos(authorization));
        CompletableFuture<List<PendenciasDTO.Seguro>> seguros = buscar("seguros", verSeguro, List.of(), () -> operacao.seguros(authorization));
        CompletableFuture<CadastrosClient.Pneus> pneus = buscar("pneus", verPneus, new CadastrosClient.Pneus(List.of(), List.of()), () -> cadastros.pneus(authorization));
        CompletableFuture<List<Revisao>> revisoes = buscar("revisões", verRevisao, List.<OperacaoClient.RevisaoBruta>of(), () -> operacao.revisoes(authorization))
                .thenApply(lista -> lista.isEmpty() ? List.<Revisao>of() : enriquecer(lista, authorization));

        CompletableFuture<List<PendenciasDTO.MedicaoAGerar>> medicoes = buscar("medições a gerar", verMedicoes, List.of(), () -> medicoesAGerar(authorization));

        boolean verManuais = BlocosPendencias.liberado(s, "manuais");
        List<PendenciasDTO.Manual> lista = verManuais ? listarManuais(s, tenant) : List.of();
        Map<String, Boolean> acesso = new LinkedHashMap<>();
        acesso.put("manuais", verManuais);
        acesso.put("manutencao", verOs);
        acesso.put("contratos", verContratos);
        acesso.put("medicoes", verMedicoes);
        acesso.put("frota", verFrota);
        acesso.put("acomp_revisao", verRevisao);
        acesso.put("seguro", verSeguro);
        acesso.put("pneus", verPneus);
        CadastrosClient.Pneus p = pneus.join();
        return new PendenciasDTO(lista, medicoes.join(), contratos.join(), revisoes.join(), ajudas.join(), documentos.join(), seguros.join(),
                s.temFuncao(FuncaoPlano.CARCACAS) ? p.pneus() : List.of(),
                s.temFuncao(FuncaoPlano.ROMANEIOS) && BlocosPendencias.liberado(s, "romaneios") ? p.romaneios() : List.of(), os.join(), acesso);
    }

    /** Ciclos fechados de contratos aprovados que ainda não têm medição. Se um dos serviços falhar, não alerta. */
    private List<PendenciasDTO.MedicaoAGerar> medicoesAGerar(String authorization) {
        List<PendenciasDTO.MedicaoAGerar> ciclos = comercial.ciclos(authorization);
        if (ciclos.isEmpty()) return ciclos;
        List<OperacaoClient.MedicaoLancada> lancadas = operacao.medicoes(authorization);
        return ciclos.stream()
                .filter(c -> lancadas.stream().noneMatch(m -> c.id().equals(m.contratoId()) && cobre(m, c)))
                .toList();
    }

    /**
     * A medição cobre o ciclo se o período dela cruza o ciclo. Lançada sem período, o operacao-service grava o
     * mês do lançamento: aí vale também o lançamento feito depois do fechamento do ciclo.
     */
    static boolean cobre(OperacaoClient.MedicaoLancada m, PendenciasDTO.MedicaoAGerar c) {
        try {
            String periodo = m.periodo() == null ? "" : m.periodo().trim();
            if (periodo.matches("\\d{4}-\\d{2}-\\d{2}\\D+\\d{4}-\\d{2}-\\d{2}")) {
                LocalDate inicio = LocalDate.parse(periodo.substring(0, 10));
                LocalDate fim = LocalDate.parse(periodo.substring(periodo.length() - 10));
                return !fim.isBefore(c.cicloInicio()) && !inicio.isAfter(c.cicloFim());
            }
            if (periodo.matches("\\d{4}-\\d{2}")) {
                if (periodo.equals(c.cicloFim().toString().substring(0, 7))) return true;
                // mês diferente do mês do lançamento foi informado de propósito: é de outro ciclo
                return m.data().startsWith(periodo) && LocalDate.parse(m.data().substring(0, 10)).isAfter(c.cicloFim());
            }
            return !LocalDate.parse(m.data().substring(0, 10)).isBefore(c.cicloInicio());
        } catch (RuntimeException dataIlegivel) {
            return false;
        }
    }

    private <T> CompletableFuture<T> buscar(String nome, boolean permitido, T padrao, Supplier<T> chamada) {
        if (!permitido) return CompletableFuture.completedFuture(padrao);
        return CompletableFuture.supplyAsync(chamada, EXECUTOR).exceptionally(e -> {
            LOG.warn("Bloco '{}' do painel indisponível: {}", nome, e.getMessage());
            return padrao;
        });
    }

    /**
     * A revisão de equipamento cadastrado guarda só o id (que pertence ao cadastros): busca placa e descrição lá.
     * A lançada à mão traz o ID/placa digitado.
     */
    @SuppressWarnings("unchecked")
    private List<Revisao> enriquecer(List<OperacaoClient.RevisaoBruta> brutas, String authorization) {
        Map<String, Map<String, Object>> porId = new HashMap<>();
        try {
            Object data = cadastros.equipamentos(authorization).get("data");
            if (data instanceof List<?> itens) {
                for (Object o : itens) {
                    if (o instanceof Map<?, ?> m) porId.put(String.valueOf(m.get("id")), (Map<String, Object>) m);
                }
            }
        } catch (RuntimeException e) {
            LOG.warn("Não foi possível consultar a frota para identificar as revisões: {}", e.getMessage());
        }
        List<Revisao> saida = new ArrayList<>();
        for (OperacaoClient.RevisaoBruta r : brutas) {
            Map<String, Object> eq = r.equipamentoId() == null ? null : porId.get(r.equipamentoId());
            if (eq != null && "vendido".equalsIgnoreCase(String.valueOf(eq.get("status")))) continue; // saiu da frota
            String placa = eq == null ? null : (String) eq.get("placa");
            // máquinas e equipamentos sem placa: vale o ID digitado no acompanhamento
            if (placa == null || placa.isBlank()) placa = r.identificacao();
            String descricao = eq == null ? null : String.join(" ", java.util.stream.Stream.of(eq.get("tipo"), eq.get("marca"), eq.get("modelo"))
                    .filter(v -> v != null && !String.valueOf(v).isBlank()).map(String::valueOf).toList());
            saida.add(new Revisao(r.id(), placa, descricao == null || descricao.isBlank() ? null : descricao, r.tipo(), r.faltaKm(), r.faltaHr()));
        }
        return saida;
    }

    private List<PendenciasDTO.Manual> listarManuais(Sessao s, Long tenant) {
        LocalDate hoje = Hoje.data();
        List<PendenciasDTO.Manual> saida = new ArrayList<>();
        for (PendenciaManual m : manuais.findByEmpresaIdOrderByIdDesc(tenant)) {
            if (!"aberta".equals(m.getStatus())) continue;
            Long dias = m.getVencimento() == null ? null : ChronoUnit.DAYS.between(hoje, m.getVencimento());
            boolean podeExcluir = s.pode("pendencias", Acao.EXCLUIR);
            saida.add(new PendenciasDTO.Manual(String.valueOf(m.getId()), m.getTitulo(), m.getDescricao(), m.getVencimento(), m.getResponsavel(),
                    m.getCriadoPor(), m.getCriadoEm(), m.getRemarcacoes(), m.getRemarcadaEm(), dias, podeExcluir, m.getFoto() != null,
                    m.getPrioridade() == null ? "media" : m.getPrioridade()));
        }
        // prioridade primeiro; dentro dela, o prazo mais próximo
        saida.sort(Comparator.<PendenciasDTO.Manual>comparingInt(m -> List.of("alta", "media", "baixa").indexOf(m.prioridade()))
                .thenComparing(PendenciasDTO.Manual::vencimento, Comparator.nullsLast(Comparator.naturalOrder())));
        return saida;
    }

    @Transactional
    public Ok executar(Sessao s, String authorization, PendenciaAcaoRequestDTO r) {
        Long tenant = s.exigir("pendencias", Acao.EDITAR);
        String acao = r.acao() == null ? "" : r.acao().trim();
        String bloco = acao.endsWith("_manual") ? "manuais" : acao.endsWith("_ajuda") ? "ajudas" : null;
        if (bloco != null && !BlocosPendencias.liberado(s, bloco)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Seu usuário não tem este bloco da Gestão à vista liberado.");
        }
        switch (acao) {
            case "criar_manual" -> {
                if (r.titulo() == null || r.titulo().isBlank()) throw ApiException.invalido("Informe o título da pendência.");
                PendenciaManual m = new PendenciaManual();
                m.setEmpresaId(tenant);
                m.setTitulo(r.titulo().trim());
                m.setDescricao(r.descricao());
                m.setVencimento(Conv.data(r.vencimento(), "vencimento"));
                m.setResponsavel(r.responsavel());
                m.setStatus("aberta");
                m.definirPrioridade(r.prioridade());
                if (r.foto() != null) m.definirFoto(r.foto());
                m.setCriadoPor(s.nome());
                m.setRemarcacoes(0);
                PendenciaManual salva = manuais.save(m);
                auditor.registrar(s, "CRIAR", "pendencias", salva.getId(), salva.getTitulo());
            }
            case "editar_manual" -> {
                if (r.titulo() == null || r.titulo().isBlank()) throw ApiException.invalido("Informe o título da pendência.");
                PendenciaManual m = carregar(tenant, r.id());
                m.setTitulo(r.titulo().trim());
                m.setDescricao(r.descricao());
                m.setVencimento(Conv.data(r.vencimento(), "vencimento"));
                m.setResponsavel(r.responsavel());
                if (r.prioridade() != null) m.definirPrioridade(r.prioridade());
                if (r.foto() != null) m.definirFoto(r.foto());
                manuais.update(m);
                auditor.registrar(s, "EDITAR", "pendencias", m.getId(), m.getTitulo());
            }
            case "concluir_manual" -> {
                PendenciaManual m = carregar(tenant, r.id());
                m.setStatus("concluida");
                m.setConcluidoPor(s.nome());
                m.setConcluidoEm(LocalDateTime.now());
                manuais.update(m);
                auditor.registrar(s, "CONCLUIR", "pendencias", m.getId(), m.getTitulo());
            }
            case "excluir_manual" -> {
                PendenciaManual m = carregar(tenant, r.id());
                if (!s.pode("pendencias", Acao.EXCLUIR)) {
                    throw new ApiException(HttpStatus.FORBIDDEN, "Seu usuário não tem permissão para excluir pendências.");
                }
                manuais.deleteByIdAndEmpresaId(m.getId(), tenant);
                auditor.registrar(s, "EXCLUIR", "pendencias", m.getId(), m.getTitulo());
            }
            case "remarcar_manual" -> {
                LocalDate novo = Conv.data(r.vencimento(), "vencimento");
                if (novo == null) throw ApiException.invalido("Informe a nova data.");
                PendenciaManual m = carregar(tenant, r.id());
                m.setVencimento(novo);
                m.setRemarcacoes((m.getRemarcacoes() == null ? 0 : m.getRemarcacoes()) + 1);
                m.setRemarcadaEm(LocalDateTime.now());
                manuais.update(m);
                auditor.registrar(s, "REMARCAR", "pendencias", m.getId(), m.getTitulo() + " -> " + novo);
            }
            case "confirmar_ajuda", "recusar_ajuda", "desfazer_ajuda" -> {
                try {
                    financeiro.acaoAjuda(authorization, new FinanceiroClient.AcaoAjuda(acao, r.ajudaId(), r.mes()));
                } catch (io.micronaut.http.client.exceptions.HttpClientResponseException e) {
                    throw new ApiException(HttpStatus.valueOf(e.getStatus().getCode()), mensagemErro(e));
                }
            }
            default -> throw ApiException.invalido("Ação inválida.");
        }
        return Ok.sim();
    }

    /** Repassa a mensagem de erro do financeiro-service (ex.: "Este mês já foi tratado."). */
    private static String mensagemErro(io.micronaut.http.client.exceptions.HttpClientResponseException e) {
        try {
            Object corpo = e.getResponse().getBody(Map.class).orElse(null);
            if (corpo instanceof Map<?, ?> m) {
                Object msg = m.get("error") != null ? m.get("error") : m.get("message");
                if (msg != null) return String.valueOf(msg);
            }
        } catch (RuntimeException ignorado) {
            // usa a mensagem padrão abaixo
        }
        return "Não foi possível concluir a ação da ajuda de custo.";
    }

    private PendenciaManual carregar(Long tenant, Object id) {
        Long codigo = Conv.longo(id, "id");
        if (codigo == null) throw ApiException.invalido("Informe a pendência.");
        return manuais.findByIdAndEmpresaId(codigo, tenant).orElseThrow(() -> ApiException.naoEncontrado("Pendência não encontrada."));
    }
}
