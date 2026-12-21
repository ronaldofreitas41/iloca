package br.com.iloca.operacao.services;

import br.com.iloca.operacao.clients.CadastrosClient;
import br.com.iloca.operacao.common.manutencao.Manutencao;
import br.com.iloca.operacao.common.manutencao.ManutencaoRequestDTO;
import br.com.iloca.operacao.common.manutencao.ManutencaoResponseDTO;
import br.com.iloca.operacao.common.revisao.Revisao;
import br.com.iloca.operacao.repositories.ManutencaoRepository;
import br.com.iloca.operacao.repositories.RevisaoRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Acao;
import br.com.iloca.shared.security.AcoesPermissao;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.transaction.annotation.Transactional;
import br.com.iloca.shared.util.Hoje;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;
import br.com.iloca.shared.util.Json;
import br.com.iloca.shared.util.Ids;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Consumer;
import io.micronaut.http.HttpStatus;
import io.micronaut.http.client.exceptions.HttpClientException;
import io.micronaut.http.client.exceptions.HttpClientResponseException;
import io.micronaut.http.context.ServerRequestContext;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Singleton
public class ManutencaoService extends CrudService<Manutencao, String, ManutencaoRequestDTO, ManutencaoResponseDTO> {

    private static final Logger LOG = LoggerFactory.getLogger(ManutencaoService.class);

    private final Json json;
    private final RevisaoRepository revisoes;

    private final PlanoManutencaoService plano;
    private final ManutencaoRepository manutencoes;
    private final CadastrosClient cadastros;

    private final Auditor auditor;

    public ManutencaoService(ManutencaoRepository repository, Auditor auditor, Json json, RevisaoRepository revisoes,
                             PlanoManutencaoService plano, CadastrosClient cadastros) {
        super(repository, auditor, "manutencao");
        this.auditor = auditor;
        this.manutencoes = repository;
        this.plano = plano;
        this.cadastros = cadastros;
        this.json = json;
        this.revisoes = revisoes;
    }

    @Override
    protected Manutencao nova() {
        return new Manutencao();
    }

    @Override
    protected void aplicar(Manutencao entidade, ManutencaoRequestDTO r) {
        if (r.pneus() != null) entidade.setPneus(json.paraTexto(r.pneus()));
        if (r.osNum() != null) entidade.setOsNum(r.osNum());
        if (r.finStatus() != null) entidade.setFinStatus(r.finStatus());
        if (r.eqId() != null) entidade.setEqId(r.eqId());
        if (r.eqLbl() != null) entidade.setEqLbl(r.eqLbl());
        if (r.placa() != null) entidade.setPlaca(r.placa());
        if (r.tipo() != null) entidade.setTipo(r.tipo());
        if (r.km() != null) entidade.setKm(Conv.decimal(r.km(), "km"));
        if (r.hr() != null) entidade.setHr(Conv.decimal(r.hr(), "hr"));
        if (r.pkm() != null) entidade.setPkm(Conv.decimal(r.pkm(), "pkm"));
        if (r.phr() != null) entidade.setPhr(Conv.decimal(r.phr(), "phr"));
        if (r.custo() != null) entidade.setCusto(r.custo());
        boolean estavaFinalizada = finalizada(entidade.getStatus());
        if (r.status() != null) entidade.setStatus(r.status());
        datasAutomaticas(entidade, estavaFinalizada);
        if (r.resp() != null) entidade.setResp(r.resp());
        if (r.ob() != null) entidade.setOb(r.ob());
        if (r.lancs() != null) entidade.setLancs(json.paraTexto(r.lancs()));
        if (r.checklist() != null) entidade.setChecklist(json.paraTexto(r.checklist()));
        if (r.fotos() != null) entidade.setFotos(json.paraTexto(r.fotos()));
    }

    /**
     * A listagem não leva as fotos (base64, dezenas de MB no total): estourava a memória do servidor ao montar a
     * resposta. As fotos vêm no detalhe (GET /manutencoes/{id}), que a tela usa para editar, visualizar e gerar o PDF.
     */
    @Override
    @Transactional
    public List<ManutencaoResponseDTO> listar(Sessao sessao) {
        Long tenant = sessao.exigir(recurso(), Acao.VER);
        return manutencoes.findByEmpresaIdOrderByIdDesc(tenant).stream().map(m -> responder(m, false)).toList();
    }

    @Override
    protected ManutencaoResponseDTO responder(Manutencao entidade) {
        return responder(entidade, true);
    }

    private ManutencaoResponseDTO responder(Manutencao entidade, boolean comFotos) {
        return new ManutencaoResponseDTO(entidade.getId(),
                json.paraObjeto(entidade.getPneus()),
                entidade.getOsNum(),
                entidade.getFinStatus(),
                entidade.getEqId(),
                entidade.getEqLbl(),
                entidade.getPlaca(),
                entidade.getTipo(),
                entidade.getEn(),
                entidade.getSa(),
                entidade.getKm(),
                entidade.getHr(),
                entidade.getPkm(),
                entidade.getPhr(),
                entidade.getCusto(),
                entidade.getStatus(),
                entidade.getResp(),
                entidade.getOb(),
                json.paraObjeto(entidade.getLancs()),
                json.paraObjeto(entidade.getChecklist()),
                comFotos ? json.paraObjeto(entidade.getFotos()) : null);
    }

    @Override
    protected String idDe(Manutencao entidade) {
        return entidade.getId();
    }

    @Override
    protected String resumo(Manutencao entidade) {
        return "Manutencao " + entidade.getId() + " - " + entidade.getPlaca();
    }

    @Override
    protected void antesDeCriar(Manutencao entidade, ManutencaoRequestDTO r, Sessao sessao) {
        entidade.setId(Ids.novo());
        exigirLeitura(entidade);
        plano.registrarDaOs(sessao, entidade, r.planoItens());
        proximaDoPlano(entidade);
        sincronizarAcompanhamento(entidade);
    }

    /**
     * Na preventiva, quem define a próxima revisão é o plano de manutenção do veículo (o item que vence primeiro),
     * já contando os itens marcados nesta OS. Veículo sem plano: mantém o que veio na OS.
     */
    private void proximaDoPlano(Manutencao m) {
        if (!preventiva(m)) return;
        Long equipamentoId = equipamento(m);
        if (equipamentoId == null) return;
        PlanoManutencaoService.Proxima p = plano.proximas(m.getEmpresaId()).get(equipamentoId);
        if (p == null) return;
        m.setPkm(p.km());
        m.setPhr(p.hr());
    }

    /**
     * Toda OS precisa do KM ou do horímetro, menos a de despesa e a de implemento (só gera despesa).
     * A OS de implemento vai pelo código automático do implemento (IMP-000001), sem veículo da frota.
     */
    private static void exigirLeitura(Manutencao m) {
        if (osDeImplemento(m)) {
            if (m.getPlaca() == null || !m.getPlaca().trim().matches("IMP-\\d+")) {
                throw ApiException.invalido("Na manutenção de implemento, selecione o implemento pelo código (IMP-...).");
            }
            m.setEqId(null);
            return;
        }
        if (m.getTipo() != null && m.getTipo().trim().equalsIgnoreCase("DESPESA")) return;
        if (implementoAvulso(m)) return;
        if ((m.getKm() == null || m.getKm().signum() <= 0) && (m.getHr() == null || m.getHr().signum() <= 0)) {
            throw ApiException.invalido("Informe o KM ou o horímetro na entrada.");
        }
    }

    /** Implemento sem placa: a OS vai pelo código automático (IMP-000001), sem veículo da frota. */
    private static boolean implementoAvulso(Manutencao m) {
        return (m.getEqId() == null || m.getEqId().isBlank()) && m.getPlaca() != null && m.getPlaca().matches("IMP-\\d+");
    }

    /** Tipo "MANUTENÇÃO IMPLEMENTO" (com ou sem acento, qualquer caixa). */
    static boolean osDeImplemento(Manutencao m) {
        return m.getTipo() != null && m.getTipo().toUpperCase(java.util.Locale.ROOT).contains("IMPLEMENTO");
    }

    private static boolean preventiva(Manutencao m) {
        return m.getTipo() != null && m.getTipo().toUpperCase().contains("PREVENTIVA");
    }

    private static Long equipamento(Manutencao m) {
        try {
            return Long.valueOf(m.getEqId());
        } catch (RuntimeException e) {
            return null; // placa sem equipamento cadastrado
        }
    }

    /** Cada tipo de OS tem o seu interruptor em Permissões (preventiva, manutenção/corretiva, troca de pneus, despesa). */
    private static void exigirTipoDeOs(Sessao sessao, String tipo) {
        String t = tipo == null ? "" : tipo.trim().toUpperCase();
        if (t.isEmpty()) return;
        if (t.contains("PREVENTIVA")) sessao.exigirAcao(AcoesPermissao.MANUTENCAO_OS_PREVENTIVA, "abrir OS de Plano de Manutenção");
        else if (t.contains("PNEU")) sessao.exigirAcao(AcoesPermissao.MANUTENCAO_OS_PNEUS, "abrir OS de troca de pneus");
        else if (t.equals("DESPESA")) sessao.exigirAcao(AcoesPermissao.MANUTENCAO_OS_DESPESA, "abrir OS de despesa");
        else sessao.exigirAcao(AcoesPermissao.MANUTENCAO_OS_CORRETIVA, "abrir OS de manutenção/corretiva");
    }

    /** Mesma regra da tela: estes status contam como OS finalizada. */
    /**
     * Entrada e saída não são digitadas (editar a data escondia o alerta de OS aberta): a entrada é o dia em que a OS
     * foi aberta e a saída, o dia em que foi finalizada. Reabrir a OS apaga a saída; ao finalizar de novo, vale o novo dia.
     * O que vier em "en"/"sa" no request é ignorado.
     */
    private static void datasAutomaticas(Manutencao os, boolean estavaFinalizada) {
        if (os.getEn() == null) os.setEn(Hoje.data());
        boolean ficaFinalizada = finalizada(os.getStatus());
        if (ficaFinalizada && !estavaFinalizada) os.setSa(Hoje.data());
        if (!ficaFinalizada) os.setSa(null);
    }

    private static boolean finalizada(String status) {
        if (status == null) return false;
        String s = status.trim().toLowerCase();
        return s.equals("finalizada") || s.equals("pago") || s.equals("concluido") || s.equals("concluída") || s.equals("concluida");
    }

    @Override
    @Transactional
    public ManutencaoResponseDTO criar(Sessao sessao, ManutencaoRequestDTO r) {
        exigirTipoDeOs(sessao, r.tipo());
        ManutencaoResponseDTO criada = super.criar(sessao, r);
        if (!pneusDaOs(criada.tipo(), criada.pneus()).isEmpty()) gravarPneus(criada, List.of());
        return criada;
    }

    @Override
    @Transactional
    public void excluir(Sessao sessao, String id) {
        Manutencao atual = carregar(sessao.exigir(recurso(), Acao.EXCLUIR), id);
        boolean temPneus = !ids(json.paraObjeto(atual.getPneus())).isEmpty();
        super.excluir(sessao, id);
        if (temPneus) chamarCadastros(token -> cadastros.excluirPneusDaOs(token, id));
    }

    /** A OS só é gravada se o estoque de pneus aceitar: o erro do cadastros desfaz a transação. */
    private void gravarPneus(ManutencaoResponseDTO os, List<String> anteriores) {
        var corpo = new CadastrosClient.PneusDaOs(os.osNum(), os.placa(), pneusDaOs(os.tipo(), os.pneus()), anteriores);
        chamarCadastros(token -> cadastros.gravarPneusDaOs(token, os.id(), corpo));
    }

    /** Só a troca de pneus movimenta o estoque. */
    private static List<String> pneusDaOs(String tipo, Object pneus) {
        return "TROCA DE PNEUS".equalsIgnoreCase(tipo == null ? "" : tipo.trim()) ? ids(pneus) : List.of();
    }

    private static List<String> ids(Object pneus) {
        if (!(pneus instanceof List<?> lista)) return List.of();
        return lista.stream()
                .map(item -> item instanceof Map<?, ?> m && m.get("pneu_id") != null ? String.valueOf(m.get("pneu_id")) : "")
                .filter(id -> !id.isBlank())
                .toList();
    }

    private static void chamarCadastros(Consumer<String> chamada) {
        String token = ServerRequestContext.currentRequest().flatMap(req -> req.getHeaders().getAuthorization())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Sessão expirada. Entre novamente."));
        try {
            chamada.accept(token);
        } catch (HttpClientResponseException e) {
            Object mensagem = e.getResponse().getBody(Map.class).map(corpo -> corpo.get("error")).orElse(null);
            throw new ApiException(e.getStatus(), mensagem == null ? "Não foi possível atualizar o estoque de pneus." : String.valueOf(mensagem));
        } catch (HttpClientException e) {
            LOG.error("Falha ao atualizar o estoque de pneus", e);
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Não foi possível atualizar o estoque de pneus agora. Tente novamente.");
        }
    }

    /** Reabrir OS finalizada (voltar o status para aberta) exige "manutencao:reabrir". */
    @Override
    @Transactional
    public ManutencaoResponseDTO atualizar(Sessao sessao, String id, ManutencaoRequestDTO r) {
        Manutencao atual = carregar(sessao.exigir(recurso(), Acao.EDITAR), id);
        if (r.status() != null && !finalizada(r.status()) && finalizada(atual.getStatus())) {
            sessao.exigirAcao(AcoesPermissao.MANUTENCAO_REABRIR, "reabrir OS finalizada");
            if (r.motivo() == null || r.motivo().trim().length() < 5) {
                throw ApiException.invalido("Informe o motivo para reabrir a OS (mínimo 5 caracteres).");
            }
        }
        if (r.tipo() != null && !r.tipo().trim().equalsIgnoreCase(atual.getTipo() == null ? "" : atual.getTipo().trim())) exigirTipoDeOs(sessao, r.tipo());
        boolean reabrindo = r.status() != null && !finalizada(r.status()) && finalizada(atual.getStatus());
        List<String> anteriores = ids(json.paraObjeto(atual.getPneus()));
        ManutencaoResponseDTO salva = super.atualizar(sessao, id, r);
        if (reabrindo) auditor.registrar(sessao, "REABRIR", recurso(), id, "%s reaberta. Motivo: %s".formatted(salva.osNum(), r.motivo().trim()));
        boolean mexeu = r.pneus() != null || r.tipo() != null;
        if (mexeu && !(anteriores.isEmpty() && pneusDaOs(salva.tipo(), salva.pneus()).isEmpty())) gravarPneus(salva, anteriores);
        return salva;
    }

    @Override
    protected void antesDeAtualizar(Manutencao entidade, ManutencaoRequestDTO r, Sessao sessao) {
        // o motivo da reabertura fica nas observações, à vista de quem abrir a OS (o status aqui já é o novo)
        if (r.motivo() != null && !r.motivo().isBlank() && r.status() != null && !finalizada(r.status())) {
            String nota = "Reaberta em %s por %s: %s".formatted(
                    Hoje.data().format(java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy")), sessao.nome(), r.motivo().trim());
            entidade.setOb(entidade.getOb() == null || entidade.getOb().isBlank() ? nota : entidade.getOb() + "\n" + nota);
        }
        // mudança só de status não cobra a leitura das OS antigas que ficaram sem ela
        if (r.tipo() != null || r.km() != null || r.hr() != null) exigirLeitura(entidade);
        plano.registrarDaOs(sessao, entidade, r.planoItens());
        proximaDoPlano(entidade);
        sincronizarAcompanhamento(entidade);
    }

    @Override
    protected void antesDeExcluir(Manutencao entidade, Sessao sessao) {
        plano.removerDaOs(entidade.getEmpresaId(), entidade.getId());
    }

    /**
     * Manutenção PREVENTIVA gera/atualiza sozinha o Acompanhamento de Revisão da placa: última revisão (km/hr),
     * intervalo (próxima - atual) e próxima revisão, sempre da preventiva mais recente.
     * Os dados de contato (motorista/responsável) e as leituras atuais são preservados.
     */
    private void sincronizarAcompanhamento(Manutencao m) {
        if (!preventiva(m)) return;
        Long equipamentoId = equipamento(m);
        if (equipamentoId == null) return; // placa sem equipamento cadastrado: não há o que acompanhar
        if (m.getKm() == null && m.getHr() == null) return;

        // todos os acompanhamentos do veículo: os da frota e os antigos feitos com a placa digitada
        List<Revisao> existentes = new ArrayList<>(revisoes.findByEmpresaIdAndEquipamentoIdOrderByIdDesc(m.getEmpresaId(), equipamentoId));
        String placa = chavePlaca(m.getPlaca());
        if (!placa.isEmpty()) {
            for (Revisao r : revisoes.findByEmpresaIdOrderByIdDesc(m.getEmpresaId())) {
                if (r.getEquipamentoId() == null && json.paraObjeto(r.getObservacoes()) instanceof Map<?, ?> o
                        && placa.equals(chavePlaca(String.valueOf(o.get("placaManual"))))) existentes.add(r);
            }
        }
        if (existentes.isEmpty()) {
            Revisao nova = new Revisao();
            nova.setEmpresaId(m.getEmpresaId());
            nova.setTipo("Acompanhamento de revisão");
            atualizarRevisao(nova, m, equipamentoId);
            revisoes.save(nova);
            return;
        }
        for (Revisao revisao : existentes) {
            if (atualizarRevisao(revisao, m, equipamentoId)) revisoes.update(revisao);
        }
    }

    /** Aplica a preventiva no acompanhamento; devolve false se ele já é de uma preventiva mais nova. */
    private boolean atualizarRevisao(Revisao revisao, Manutencao m, Long equipamentoId) {
        Map<String, Object> dados = new LinkedHashMap<>();
        if (json.paraObjeto(revisao.getObservacoes()) instanceof Map<?, ?> atual) {
            atual.forEach((k, v) -> dados.put(String.valueOf(k), v));
        }
        // só a preventiva mais recente comanda o acompanhamento
        Object anterior = dados.get("ultimaOsData");
        LocalDate data = m.getEn() != null ? m.getEn() : LocalDate.now();
        if (anterior != null && m.getEn() != null) {
            try {
                if (LocalDate.parse(String.valueOf(anterior)).isAfter(data)) return false;
            } catch (RuntimeException ignorado) {
                // data antiga ilegível: segue e sobrescreve
            }
        }

        boolean contatoDepois = revisao.getDataRealizacao() != null && revisao.getDataRealizacao().isAfter(data);
        leitura(dados, "kmAtual", m.getKm());
        leitura(dados, "hrAtual", m.getHr());

        // base da revisão = último e maior lançamento (a 1ª vez, a leitura da OS; o KM inicial da frota fica no plano)
        BigDecimal baseKm = maior(revisao.getKmAtual(), m.getKm());
        BigDecimal baseHr = maior(revisao.getHorasAtual(), m.getHr());

        dados.put("origem", "frota");
        dados.put("ultimaOs", m.getOsNum() == null ? "" : m.getOsNum());
        dados.put("ultimaOsData", data.toString());
        dados.put("placaManual", "");
        dados.put("intervaloKm", intervalo(baseKm, m.getPkm()));
        dados.put("intervaloHr", intervalo(baseHr, m.getPhr()));

        revisao.setEquipamentoId(equipamentoId);
        if (!contatoDepois) revisao.setDataRealizacao(data);
        revisao.setKmAtual(baseKm);
        revisao.setKmProxima(m.getPkm());
        revisao.setHorasAtual(baseHr);
        revisao.setHorasProxima(m.getPhr());
        revisao.setStatus("em_dia");
        revisao.setObservacoes(json.paraTexto(dados));
        return true;
    }

    /** Leitura atual = a maior entre a já registrada (contato/OS anterior) e a da OS: nunca recua. */
    private static void leitura(Map<String, Object> dados, String chave, BigDecimal daOs) {
        if (daOs == null) return;
        BigDecimal atual;
        try {
            atual = new BigDecimal(String.valueOf(dados.get(chave)).trim());
        } catch (NumberFormatException e) {
            atual = null;
        }
        if (atual == null || daOs.compareTo(atual) > 0) dados.put(chave, daOs.stripTrailingZeros().toPlainString());
    }

    private static BigDecimal maior(BigDecimal a, BigDecimal b) {
        if (a == null) return b;
        if (b == null) return a;
        return a.compareTo(b) >= 0 ? a : b;
    }

    private static String chavePlaca(String placa) {
        return placa == null ? "" : placa.replaceAll("[^A-Za-z0-9]", "").toUpperCase();
    }

    /** Intervalo da revisão = próxima - atual (só quando ambos existem e o resultado é positivo). */
    private static String intervalo(BigDecimal atual, BigDecimal proxima) {
        if (atual == null || proxima == null) return "";
        BigDecimal dif = proxima.subtract(atual);
        return dif.signum() > 0 ? dif.stripTrailingZeros().toPlainString() : "";
    }
}
