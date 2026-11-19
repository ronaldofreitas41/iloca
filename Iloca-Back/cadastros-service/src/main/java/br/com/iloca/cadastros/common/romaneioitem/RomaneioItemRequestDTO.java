package br.com.iloca.cadastros.common.romaneioitem;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** Corpo de criação/edição. Campos ausentes não alteram o registro; empresa_id nunca é aceito do cliente. */
@Serdeable
public record RomaneioItemRequestDTO(
        @JsonProperty("romaneio_id") Object romaneioId,
        @JsonProperty("pneu_id") String pneuId,
        @JsonProperty("resultado") String resultado,
        @JsonProperty("pct_borracha") Object pctBorracha,
        @JsonProperty("valor_reforma") Object valorReforma,
        @JsonProperty("observacao") String observacao) {}
