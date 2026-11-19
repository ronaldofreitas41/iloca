package br.com.iloca.comercial.services;

import br.com.iloca.shared.report.ConsultaJdbc;
import br.com.iloca.shared.security.Acao;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Hoje;
import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import jakarta.inject.Singleton;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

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

    private final ConsultaJdbc jdbc;

    public AlertasComercialService(ConsultaJdbc jdbc) {
        this.jdbc = jdbc;
    }

    /** Contratos vencidos ou a até 15 dias de vencer e ainda sem renovação: hora de combinar um novo com o cliente. */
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
                WHERE empresa_id = ? AND data_fim IS NOT NULL AND data_fim <= ? AND (status IS NULL OR status <> 'dados_incompletos')
                ORDER BY data_fim""", tenant, hoje.plusDays(DIAS_CONTRATO))) {
            String numero = c.get("numero") == null ? null : String.valueOf(c.get("numero"));
            if (renovados.contains("Renovação do contrato " + numero)) continue;
            LocalDate fim = LocalDate.parse(String.valueOf(c.get("data_fim")));
            saida.add(new ContratoAVencer(String.valueOf(c.get("id")), numero, (String) c.get("contratante"), (String) c.get("obra"), fim,
                    ChronoUnit.DAYS.between(hoje, fim)));
        }
        return saida;
    }
}
