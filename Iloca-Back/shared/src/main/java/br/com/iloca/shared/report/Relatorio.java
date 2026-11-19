package br.com.iloca.shared.report;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

import java.util.List;
import java.util.Map;

/** Mesmo formato consumido pela tela de Relatórios. */
@Serdeable
public record Relatorio(
        @JsonProperty("titulo") String titulo,
        @JsonProperty("colunas") List<Coluna> colunas,
        @JsonProperty("linhas") List<Map<String, Object>> linhas,
        @JsonProperty("totais") Map<String, Double> totais,
        /** Colunas somadas no modo simplificado (agrupado por empresa). */
        @JsonProperty("somar") List<String> somar) {}
