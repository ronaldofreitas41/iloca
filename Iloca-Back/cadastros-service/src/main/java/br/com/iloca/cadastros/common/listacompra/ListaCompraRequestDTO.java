package br.com.iloca.cadastros.common.listacompra;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

@Serdeable
public record ListaCompraRequestDTO(
        @JsonProperty("quantidade") Object quantidade,
        @JsonProperty("descricao") String descricao,
        @JsonProperty("data") Object data,
        @JsonProperty("fornecedor") String fornecedor,
        @JsonProperty("vendedor") String vendedor,
        @JsonProperty("telefone") String telefone) {}
