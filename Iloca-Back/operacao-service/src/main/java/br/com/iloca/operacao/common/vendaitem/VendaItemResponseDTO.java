package br.com.iloca.operacao.common.vendaitem;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.math.BigDecimal;

@Serdeable
public record VendaItemResponseDTO(
        @JsonProperty("id") String id,
        @JsonProperty("venda_id") String vendaId,
        @JsonProperty("descricao") String descricao,
        @JsonProperty("quantidade") BigDecimal quantidade,
        @JsonProperty("valor") BigDecimal valor,
        @JsonProperty("tipo") String tipo,
        @JsonProperty("fonte") String fonte) {}
