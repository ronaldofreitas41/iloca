package br.com.iloca.operacao.common.seguro;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** Corpo de criação/edição. Campos ausentes não alteram o registro; empresa_id nunca é aceito do cliente. */
@Serdeable
public record SeguroRequestDTO(
        @JsonProperty("placas") Object placas,
        @JsonProperty("numero") String numero,
        @JsonProperty("seguradora") String seguradora,
        @JsonProperty("numero_apolice") String numeroApolice,
        @JsonProperty("data_inicio") Object dataInicio,
        @JsonProperty("data_fim") Object dataFim,
        @JsonProperty("valor") Object valor,
        @JsonProperty("franquia") Object franquia,
        @JsonProperty("status") String status,
        @JsonProperty("observacoes") String observacoes,
        @JsonProperty("criado_em") Object criadoEm) {}
