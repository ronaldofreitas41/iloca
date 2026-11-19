package br.com.iloca.operacao.common.vendaitem;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** Corpo de criação/edição. Campos ausentes não alteram o registro; empresa_id nunca é aceito do cliente. */
@Serdeable
public record VendaItemRequestDTO(
        @JsonProperty("venda_id") String vendaId,
        @JsonProperty("descricao") String descricao,
        @JsonProperty("quantidade") Object quantidade,
        @JsonProperty("valor") Object valor,
        @JsonProperty("tipo") String tipo,
        @JsonProperty("fonte") String fonte) {}
