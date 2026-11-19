package br.com.iloca.operacao.common.nfitem;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.math.BigDecimal;

@Serdeable
public record NfItemResponseDTO(
        @JsonProperty("id") String id,
        @JsonProperty("nota_fiscal_id") String notaFiscalId,
        @JsonProperty("descicao") String descicao,
        @JsonProperty("quantidade") Integer quantidade,
        @JsonProperty("valor") BigDecimal valor) {}
