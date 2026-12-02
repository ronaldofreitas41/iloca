package br.com.iloca.cadastros.common.listacompra;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Serdeable
public record ListaCompraResponseDTO(
        @JsonProperty("id") Long id,
        @JsonProperty("quantidade") BigDecimal quantidade,
        @JsonProperty("descricao") String descricao,
        @JsonProperty("data") LocalDate data,
        @JsonProperty("fornecedor") String fornecedor,
        @JsonProperty("vendedor") String vendedor,
        @JsonProperty("telefone") String telefone,
        @JsonProperty("status") String status,
        @JsonProperty("comprado_em") LocalDateTime compradoEm,
        @JsonProperty("comprado_por") String compradoPor,
        @JsonProperty("criado_por") String criadoPor,
        @JsonProperty("criado_em") LocalDateTime criadoEm) {}
