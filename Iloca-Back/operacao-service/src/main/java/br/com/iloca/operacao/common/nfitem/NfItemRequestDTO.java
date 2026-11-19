package br.com.iloca.operacao.common.nfitem;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** Corpo de criação/edição. Campos ausentes não alteram o registro; empresa_id nunca é aceito do cliente. */
@Serdeable
public record NfItemRequestDTO(
        @JsonProperty("nota_fiscal_id") String notaFiscalId,
        @JsonProperty("descicao") String descicao,
        @JsonProperty("quantidade") Object quantidade,
        @JsonProperty("valor") Object valor) {}
