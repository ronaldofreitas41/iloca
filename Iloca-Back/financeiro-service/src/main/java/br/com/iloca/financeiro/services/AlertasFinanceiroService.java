package br.com.iloca.financeiro.services;

import br.com.iloca.financeiro.common.ajudamotorista.AjudaMotorista;
import br.com.iloca.financeiro.common.despesa.Despesa;
import br.com.iloca.financeiro.repositories.AjudaMotoristaRepository;
import br.com.iloca.financeiro.repositories.DespesaRepository;
import br.com.iloca.shared.crud.Ok;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Acao;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.sequence.SequenciaService;
import br.com.iloca.shared.util.Conv;
import br.com.iloca.shared.util.Hoje;
import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import io.micronaut.transaction.annotation.Transactional;
import jakarta.inject.Singleton;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/**
 * Ajudas de custo recorrentes no painel Gestão à vista. Cada mês da ajuda entra 7 dias antes do vencimento e o painel
 * mostra uma linha por ajuda, com o mês pendente mais antigo (tratado esse, aparece o seguinte);
 * confirmar gera a conta a pagar do mês, recusar apenas tira o mês da lista, desfazer volta o mês para pendente.
 * Os meses já tratados ficam em ajudas_motorista.meses_tratados ("2026-01,2026-02").
 */
@Singleton
public class AlertasFinanceiroService {

    private static final int DIAS_ANTECEDENCIA = 7;
    private static final String RECURSO = "ajudas_motoristas";
    private static final String ORIGEM = "ajuda_motorista";

    @Serdeable
    public record Ajuda(
            @JsonProperty("ajudaId") String ajudaId,
            @JsonProperty("mes") String mes,
            @JsonProperty("vencimento") LocalDate vencimento,
            @JsonProperty("diasParaVencer") Long diasParaVencer,
            @JsonProperty("motorista") String motorista,
            @JsonProperty("empresa") String empresa,
            @JsonProperty("placa") String placa,
            /** nulo quando o usuário não pode ver os valores deste corretor */
            @JsonProperty("valor") BigDecimal valor,
            @JsonProperty("tipo") String tipo) {}

    @Serdeable
    public record AcaoAjuda(
            @JsonProperty("acao") String acao,
            @JsonProperty("ajudaId") Object ajudaId,
            @JsonProperty("mes") String mes) {}

    private final AjudaMotoristaRepository ajudas;
    private final DespesaRepository despesas;
    private final SequenciaService sequencias;
    private final Auditor auditor;

    public AlertasFinanceiroService(AjudaMotoristaRepository ajudas, DespesaRepository despesas, SequenciaService sequencias, Auditor auditor) {
        this.ajudas = ajudas;
        this.despesas = despesas;
        this.sequencias = sequencias;
        this.auditor = auditor;
    }

    @Transactional
    public List<Ajuda> listar(Sessao s) {
        // motoristas e corretores têm permissões próprias: cada um vê só os tipos liberados
        if (!s.pode(RECURSO, Acao.VER) && !s.pode(AjudaMotoristaService.CORRETORES, Acao.VER)) s.exigir(RECURSO, Acao.VER);
        Long tenant = s.tenant();
        LocalDate hoje = Hoje.data();
        LocalDate limite = hoje.plusDays(DIAS_ANTECEDENCIA);
        List<Ajuda> saida = new ArrayList<>();
        for (AjudaMotorista a : ajudas.findByEmpresaIdOrderByIdDesc(tenant)) {
            if (Boolean.FALSE.equals(a.getAtivo()) || !Integer.valueOf(1).equals(a.getRecorrente()) || a.getData() == null) continue;
            if (!AjudaMotoristaService.podeVer(s, a)) continue;
            Set<String> tratados = tratados(a);
            LocalDate base = a.getData().toLocalDate();
            YearMonth ym = YearMonth.from(base);
            for (int i = 0; i < 240; i++, ym = ym.plusMonths(1)) {
                LocalDate venc = vencimento(base, ym);
                if (venc.isAfter(limite)) break;
                if (tratados.contains(ym.toString())) continue;
                saida.add(new Ajuda(String.valueOf(a.getId()), ym.toString(), venc, ChronoUnit.DAYS.between(hoje, venc),
                        a.getMotorista(), a.getEmpresa(), a.getPlaca(),
                        AjudaMotoristaService.valoresVisiveis(s, a) ? a.getValor() : null,
                        a.getTipo() == null ? AjudaMotoristaService.MOTORISTA : a.getTipo()));
                break; // um alerta por ajuda: os meses seguintes aparecem depois que este for tratado
            }
        }
        saida.sort((x, y) -> x.vencimento().compareTo(y.vencimento()));
        return saida;
    }

    @Transactional
    public Ok executar(Sessao s, AcaoAjuda r) {
        Long tenant = s.tenant();
        Long id = Conv.longo(r.ajudaId(), "ajudaId");
        if (id == null || r.mes() == null || !r.mes().matches("\\d{4}-\\d{2}")) throw ApiException.invalido("Informe a ajuda e o mês.");
        AjudaMotorista a = ajudas.findByIdAndEmpresaId(id, tenant).orElseThrow(() -> ApiException.naoEncontrado("Ajuda de custo não encontrada."));
        s.exigir(AjudaMotoristaService.recursoDo(a), Acao.EDITAR);
        String acao = r.acao() == null ? "" : r.acao().trim();
        Set<String> tratados = tratados(a);
        String chave = "AJ" + a.getId() + ":" + r.mes();
        switch (acao) {
            case "confirmar_ajuda" -> {
                if (tratados.contains(r.mes())) throw ApiException.invalido("Este mês já foi tratado.");
                if (a.getData() == null) throw ApiException.invalido("A ajuda não tem data de vencimento.");
                YearMonth ym = YearMonth.parse(r.mes());
                LocalDate venc = vencimento(a.getData().toLocalDate(), ym);
                Despesa d = new Despesa();
                d.setEmpresaId(tenant);
                d.setOrigem(ORIGEM);
                d.setOsItemId(chave);
                d.setDescricao("Ajuda de custo - " + (a.getMotorista() == null ? "motorista" : a.getMotorista())
                        + " (" + ym.format(DateTimeFormatter.ofPattern("MM/yyyy")) + ")");
                d.setCategoria("Ajuda de custo");
                d.setFornecedor(a.getMotorista());
                d.setDataCompetencia(venc);
                d.setDataVencimento(venc);
                d.setValor(a.getValor() == null ? BigDecimal.ZERO : a.getValor());
                d.setStatusDisp("pendente");
                d.setPlaca(a.getPlaca());
                d.setObservacoes(a.getObservacoes());
                d.setNumDesp(sequencias.proximo(tenant, "DESP"));
                Despesa salva = despesas.save(d);
                auditor.registrar(s, "CRIAR", "despesas", salva.getId(), "Ajuda de custo confirmada " + chave);
                tratados.add(r.mes());
                a.setConfirmaUser(s.nome());
            }
            case "recusar_ajuda" -> {
                if (tratados.contains(r.mes())) throw ApiException.invalido("Este mês já foi tratado.");
                tratados.add(r.mes());
                auditor.registrar(s, "RECUSAR", RECURSO, a.getId(), "Ajuda recusada " + chave);
            }
            case "desfazer_ajuda" -> {
                // desfazer apaga a conta a pagar: exige permissão de excluir em Contas a Pagar
                if (!s.pode("contas_pagar", Acao.EXCLUIR)) throw new ApiException(io.micronaut.http.HttpStatus.FORBIDDEN, "Seu usuário não tem permissão para excluir contas a pagar.");
                if (!tratados.remove(r.mes())) throw ApiException.invalido("Este mês não foi confirmado.");
                for (Despesa d : despesas.findByEmpresaIdOrderByIdDesc(tenant)) {
                    if (!chave.equals(d.getOsItemId())) continue;
                    if (!"pendente".equals(d.getStatusDisp())) {
                        throw ApiException.invalido("A conta a pagar desta ajuda já foi baixada. Estorne o pagamento antes de desfazer.");
                    }
                    despesas.deleteByIdAndEmpresaId(d.getId(), tenant);
                    auditor.registrar(s, "EXCLUIR", "despesas", d.getId(), "Ajuda de custo desfeita " + chave);
                }
            }
            default -> throw ApiException.invalido("Ação inválida.");
        }
        a.setMesesTratados(String.join(",", tratados));
        ajudas.update(a);
        return Ok.sim();
    }

    private static Set<String> tratados(AjudaMotorista a) {
        Set<String> meses = new LinkedHashSet<>();
        if (a.getMesesTratados() != null) {
            Arrays.stream(a.getMesesTratados().split(",")).map(String::trim).filter(m -> !m.isEmpty()).forEach(meses::add);
        }
        return meses;
    }

    /** Mesmo dia da data base em cada mês (dia 31 vira o último dia dos meses menores). */
    private static LocalDate vencimento(LocalDate base, YearMonth ym) {
        return ym.atDay(Math.min(base.getDayOfMonth(), ym.lengthOfMonth()));
    }
}
