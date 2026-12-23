package br.com.iloca.operacao.services;

import br.com.iloca.shared.security.FuncaoPlano;
import br.com.iloca.shared.report.ConsultaJdbc;
import br.com.iloca.shared.security.Acao;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Hoje;
import br.com.iloca.shared.util.Json;
import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import jakarta.inject.Singleton;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/** Fatia do painel Gestão à vista que pertence à operação: seguros a vencer e revisões vencidas. */
@Singleton
public class AlertasOperacaoService {

    private static final int DIAS_SEGURO = 15;
    private static final int DIAS_OS_ABERTA = 3;

    @Serdeable
    public record OsAberta(
            @JsonProperty("id") String id,
            @JsonProperty("os_num") String osNum,
            @JsonProperty("placa") String placa,
            @JsonProperty("tipo") String tipo,
            @JsonProperty("entrada") LocalDate entrada,
            @JsonProperty("diasAberta") long diasAberta) {}

    @Serdeable
    public record Seguro(
            @JsonProperty("id") String id,
            @JsonProperty("seguradora") String seguradora,
            @JsonProperty("numero_apolice") String numeroApolice,
            @JsonProperty("data_fim") LocalDate dataFim,
            @JsonProperty("diasParaVencer") Long diasParaVencer,
            @JsonProperty("placas") List<String> placas) {}

    /**
     * equipamentoId é resolvido para placa/descrição pelo alertas-service (o equipamento pertence ao cadastros).
     * identificacao é o ID/placa digitado à mão quando o acompanhamento não usa um equipamento cadastrado.
     */
    @Serdeable
    public record Revisao(
            @JsonProperty("id") String id,
            @JsonProperty("equipamentoId") String equipamentoId,
            @JsonProperty("tipo") String tipo,
            @JsonProperty("faltaKm") Double faltaKm,
            @JsonProperty("faltaHr") Double faltaHr,
            @JsonProperty("identificacao") String identificacao) {}

    /** Medição já lançada para um contrato (usada para saber quais ciclos ainda faltam medir). */
    @Serdeable
    public record MedicaoLancada(
            @JsonProperty("contratoId") String contratoId,
            @JsonProperty("periodo") String periodo,
            @JsonProperty("data") String data) {}

    private final ConsultaJdbc jdbc;
    private final Json json;

    private final PlanoManutencaoService plano;

    public AlertasOperacaoService(ConsultaJdbc jdbc, Json json, PlanoManutencaoService plano) {
        this.plano = plano;
        this.jdbc = jdbc;
        this.json = json;
    }

    /** Apólices vencidas ou que vencem em até 15 dias (exceto canceladas). */
    public List<Seguro> seguros(Sessao s) {
        Long tenant = s.exigir("seguro", Acao.VER);
        LocalDate hoje = Hoje.data();
        List<Seguro> saida = new ArrayList<>();
        for (Map<String, Object> r : jdbc.linhas("""
                SELECT id, seguradora, numero_apolice, data_fim, placas FROM seguros
                WHERE empresa_id = ? AND data_fim IS NOT NULL AND data_fim <= ? AND (status IS NULL OR status <> 'Cancelado')
                ORDER BY data_fim""", tenant, hoje.plusDays(DIAS_SEGURO))) {
            LocalDate fim = LocalDate.parse(String.valueOf(r.get("data_fim")));
            saida.add(new Seguro(String.valueOf(r.get("id")), (String) r.get("seguradora"), (String) r.get("numero_apolice"), fim,
                    ChronoUnit.DAYS.between(hoje, fim), placas(r.get("placas"))));
        }
        return saida;
    }

    /** OS não finalizadas com entrada há 3 dias ou mais. */
    public List<OsAberta> osAbertas(Sessao s) {
        Long tenant = s.exigir("manutencao", Acao.VER);
        LocalDate hoje = Hoje.data();
        return jdbc.linhas("""
                SELECT id, os_num, placa, tipo, en FROM manutencoes
                WHERE empresa_id = ? AND en IS NOT NULL AND en <= ?
                  AND LOWER(TRIM(COALESCE(status, ''))) NOT IN ('finalizada', 'pago', 'concluido', 'concluída', 'concluida')
                ORDER BY en, id""", tenant, hoje.minusDays(DIAS_OS_ABERTA))
                .stream().map(r -> {
                    LocalDate entrada = LocalDate.parse(String.valueOf(r.get("en")));
                    return new OsAberta(String.valueOf(r.get("id")), (String) r.get("os_num"), (String) r.get("placa"), (String) r.get("tipo"),
                            entrada, ChronoUnit.DAYS.between(entrada, hoje));
                })
                .toList();
    }

    public List<MedicaoLancada> medicoes(Sessao s) {
        Long tenant = s.exigir("medicoes", Acao.VER);
        return jdbc.linhas("""
                SELECT contrato_id, periodo, data_medicao FROM medicoes
                WHERE empresa_id = ? AND contrato_id IS NOT NULL AND (papel IS NULL OR papel = 'contratante')""", tenant)
                .stream().map(r -> new MedicaoLancada(String.valueOf(r.get("contrato_id")), (String) r.get("periodo"),
                        String.valueOf(r.get("data_medicao"))))
                .toList();
    }

    /** Revisões em que a quilometragem ou as horas atuais já passaram da próxima revisão (ou marcadas como vencidas). */
    public List<Revisao> revisoes(Sessao s) {
        Long tenant = s.exigir("acomp_revisao", Acao.VER);
        List<Revisao> saida = new ArrayList<>();
        boolean verFrota = s.temFuncao(FuncaoPlano.REVISAO_FROTA);
        boolean verTerceiros = s.temFuncao(FuncaoPlano.REVISAO_TERCEIROS);
        var itensPlano = plano.calculados(tenant);
        // veículo com plano: o plano prevalece e alerta item a item (abaixo); o acompanhamento dele não alerta de novo
        java.util.Set<String> comPlano = new java.util.HashSet<>();
        itensPlano.forEach(i -> comPlano.add(String.valueOf(i.equipamentoId())));
        var frota = plano.leiturasDaFrota();
        for (Map<String, Object> r : jdbc.linhas("""
                SELECT id, equipamento_id, tipo, km_proxima, horas_proxima, status, observacoes FROM revisoes
                WHERE empresa_id = ? ORDER BY id DESC""", tenant)) {
            if (r.get("equipamento_id") != null && comPlano.contains(String.valueOf(r.get("equipamento_id")))) continue;
            Object obs = r.get("observacoes") == null ? null : json.paraObjeto(String.valueOf(r.get("observacoes")));
            Double kmAtual = null;
            Double hrAtual = null;
            String identificacao = null;
            Object origem = obs instanceof Map<?, ?> m ? m.get("origem") : null;
            if (obs instanceof Map<?, ?> m) {
                kmAtual = numero(m.get("kmAtual"));
                hrAtual = numero(m.get("hrAtual"));
                identificacao = texto(m.get("placaManual"));
            }
            // mesma regra do RevisaoService: sem origem gravada, vale o vínculo com o veículo sem placa digitada
            boolean daPropria = texto(origem) != null ? "frota".equals(origem) : r.get("equipamento_id") != null && identificacao == null;
            if (daPropria ? !verFrota : !verTerceiros) continue; // fora do plano da empresa
            if (r.get("equipamento_id") != null) {
                var daFrota = frota.get(Long.valueOf(String.valueOf(r.get("equipamento_id"))));
                if (daFrota != null) {
                    kmAtual = maior(kmAtual, numero(daFrota.km()));
                    hrAtual = maior(hrAtual, numero(daFrota.hr()));
                }
            }
            Double faltaKm = r.get("km_proxima") instanceof Number kp && kmAtual != null && kmAtual > 0 ? kp.doubleValue() - kmAtual : null;
            Double faltaHr = r.get("horas_proxima") instanceof Number hp && hrAtual != null && hrAtual > 0 ? hp.doubleValue() - hrAtual : null;
            boolean vencida = (faltaKm != null && faltaKm <= 0) || (faltaHr != null && faltaHr <= 0) || "vencida".equals(r.get("status"));
            if (!vencida) continue;
            saida.add(new Revisao(String.valueOf(r.get("id")), r.get("equipamento_id") == null ? null : String.valueOf(r.get("equipamento_id")),
                    (String) r.get("tipo"), faltaKm, faltaHr, identificacao));
        }
        // itens vencidos do plano de manutenção entram no mesmo bloco
        for (var i : itensPlano) {
            if (!verFrota) break;
            if (!i.vencido() || i.adiado()) continue;
            saida.add(new Revisao("plano-" + i.id(), String.valueOf(i.equipamentoId()), i.nome(),
                    i.faltaKm() == null ? null : i.faltaKm().doubleValue(), i.faltaHr() == null ? null : i.faltaHr().doubleValue(), null));
        }
        return saida;
    }

    private static Double maior(Double a, Double b) {
        if (a == null) return b;
        return b == null || a >= b ? a : b;
    }

    private static String texto(Object v) {
        return v == null || String.valueOf(v).isBlank() ? null : String.valueOf(v).trim();
    }

    private static Double numero(Object v) {
        if (v == null) return null;
        try {
            double d = v instanceof Number n ? n.doubleValue() : Double.parseDouble(String.valueOf(v));
            return Double.isFinite(d) ? d : null;
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private List<String> placas(Object bruto) {
        Object lista = bruto == null ? null : json.paraObjeto(String.valueOf(bruto));
        if (!(lista instanceof List<?> itens)) return List.of();
        List<String> saida = new ArrayList<>();
        for (Object o : itens) saida.add(String.valueOf(o));
        return saida;
    }
}
