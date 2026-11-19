package br.com.iloca.cadastros.common.romaneioitem;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.math.BigDecimal;

@Serdeable
public record RomaneioItemResponseDTO(
        @JsonProperty("id") Long id,
        @JsonProperty("romaneio_id") Long romaneioId,
        @JsonProperty("pneu_id") String pneuId,
        @JsonProperty("resultado") String resultado,
        @JsonProperty("pct_borracha") Integer pctBorracha,
        @JsonProperty("valor_reforma") BigDecimal valorReforma,
        @JsonProperty("observacao") String observacao) {}
