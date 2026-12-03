package br.com.iloca.operacao.common.plano;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

@Serdeable
public record PlanoItemRequestDTO(
        @JsonProperty("equipamentoId") Object equipamentoId,
        @JsonProperty("nome") String nome,
        @JsonProperty("intervaloKm") Object intervaloKm,
        @JsonProperty("intervaloHr") Object intervaloHr,
        @JsonProperty("baseKm") Object baseKm,
        @JsonProperty("baseHr") Object baseHr) {}
