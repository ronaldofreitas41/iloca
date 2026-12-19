package br.com.iloca.comercial.services;

import br.com.iloca.shared.report.ConsultaJdbc;
import br.com.iloca.shared.security.Acao;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Hoje;
import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import jakarta.inject.Singleton;

import java.time.LocalDate;
import java.time.YearMonth;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Fatia do painel Gestão à vista que pertence ao comercial: contratos a vencer. */
@Singleton
public class AlertasComercialService {

    private static final int DIAS_CONTRATO = 15;

    @Serdeable
    public record ContratoAVencer(
            @JsonProperty("id") String id,
            @JsonProperty("numero") String numero,
            @JsonProperty("contratante") String contratante,
            @JsonProperty("obra") String obra,
            @JsonProperty("data_fim") LocalDate dataFim,
            @JsonProperty("diasParaVencer") Long diasParaVencer) {}

    /** Último ciclo de medição já fechado de um contrato aprovado. */
    @Serdeable
    public record Ciclo(
            @JsonProperty("id") String id,
            @JsonProperty("numero") String numero,
            @JsonProperty("contratante") String contratante,
            @JsonProperty("obra") String obra,
            @JsonProperty("ciclo") String ciclo,
            @JsonProperty("cicloInicio") LocalDate cicloInicio,
            @JsonProperty("cicloFim") LocalDate cicloFim,
            @JsonProperty("diasAtraso") long diasAtraso) {}

    private static final Pattern INTERVALO = Pattern.compile("(\\d{1,2})\\s*a\\s*(\\d{1,2})");

    private final ConsultaJdbc jdbc;

    public AlertasComercialService(ConsultaJdbc jdbc) {
        this.jdbc = jdbc;
    }

    /** Contratos aprovados e vigentes com um ciclo fechado (alerta a partir de D+1; diasAtraso 0 = gerar hoje); quem já foi medido é descartado pelo alertas-service. */
    public List<Ciclo> ciclos(Sessao s) {
        Long tenant = s.exigir("medicoes", Acao.VER);
        LocalDate hoje = Hoje.data();
        List<Ciclo> saida = new ArrayList<>();
        for (Map<String, Object> c : jdbc.linhas("""
                SELECT id, numero, contratante, obra, ciclo_medicao, data_inicio FROM contratos
                WHERE empresa_id = ? AND status = 'aprovado' AND data_inicio IS NOT NULL AND (data_fim IS NULL OR data_fim >= ?)
                ORDER BY id""", tenant, hoje)) {
            String ciclo = c.get("ciclo_medicao") == null ? "" : String.valueOf(c.get("ciclo_medicao"));
            // o ciclo só conta como fechado a partir do dia seguinte ao último dia (D+1): "21 a 20" avisa no dia 21
            LocalDate fim = ultimoFechamento(ciclo, hoje.minusDays(1));
            LocalDate inicio = ultimoFechamento(ciclo, fim.minusDays(1)).plusDays(1);
            LocalDate inicioContrato = LocalDate.parse(String.valueOf(c.get("data_inicio")));
            if (fim.isBefore(inicioContrato)) continue;
            saida.add(new Ciclo(String.valueOf(c.get("id")), (String) c.get("numero"), (String) c.get("contratante"), (String) c.get("obra"),
                    ciclo, inicio.isBefore(inicioContrato) ? inicioContrato : inicio, fim, ChronoUnit.DAYS.between(fim.plusDays(1), hoje)));
        }
        return saida;
    }

    /**
     * Data em que fechou o ciclo mais recente até "ate". "21 a 20" fecha no dia 20; "01 a 30/31" e os textos sem
     * dias (ex.: "Conforme calendário do contratante") fecham no último dia do mês.
     */
    static LocalDate ultimoFechamento(String ciclo, LocalDate ate) {
        Matcher m = INTERVALO.matcher(ciclo);
        int dia = m.find() && Integer.parseInt(m.group(1)) > 1 ? Integer.parseInt(m.group(2)) : 31;
        YearMonth mes = YearMonth.from(ate);
        LocalDate fechamento = mes.atDay(Math.max(1, Math.min(dia, mes.lengthOfMonth())));
        if (!fechamento.isAfter(ate)) return fechamento;
        YearMonth anterior = mes.minusMonths(1);
        return anterior.atDay(Math.max(1, Math.min(dia, anterior.lengthOfMonth())));
    }

    /** Contratos a até 15 dias de vencer e sem renovação. Finalizado ou com o prazo encerrado não alerta mais. */
    public List<ContratoAVencer> contratos(Sessao s) {
        Long tenant = s.exigir("contratos", Acao.VER);
        LocalDate hoje = Hoje.data();
        Set<String> renovados = new HashSet<>();
        for (Map<String, Object> r : jdbc.linhas("SELECT descricao FROM contratos WHERE empresa_id = ? AND descricao LIKE 'Renovação do contrato %'", tenant)) {
            renovados.add(String.valueOf(r.get("descricao")));
        }
        List<ContratoAVencer> saida = new ArrayList<>();
        for (Map<String, Object> c : jdbc.linhas("""
                SELECT id, numero, contratante, obra, data_fim FROM contratos
                WHERE empresa_id = ? AND data_fim BETWEEN ? AND ? AND (status IS NULL OR status NOT IN ('dados_incompletos', 'finalizado'))
                ORDER BY data_fim""", tenant, hoje, hoje.plusDays(DIAS_CONTRATO))) {
            String numero = c.get("numero") == null ? null : String.valueOf(c.get("numero"));
            if (renovados.contains("Renovação do contrato " + numero)) continue;
            LocalDate fim = LocalDate.parse(String.valueOf(c.get("data_fim")));
            saida.add(new ContratoAVencer(String.valueOf(c.get("id")), numero, (String) c.get("contratante"), (String) c.get("obra"), fim,
                    ChronoUnit.DAYS.between(hoje, fim)));
        }
        return saida;
    }
}
