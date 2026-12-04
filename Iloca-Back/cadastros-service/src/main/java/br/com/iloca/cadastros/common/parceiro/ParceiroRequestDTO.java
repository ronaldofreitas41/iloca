package br.com.iloca.cadastros.common.parceiro;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** Corpo de criação/edição. Campos ausentes não alteram o registro; empresa_id nunca é aceito do cliente. */
@Serdeable
public record ParceiroRequestDTO(
        @JsonProperty("banco") String banco,
        @JsonProperty("agencia") String agencia,
        @JsonProperty("conta") String conta,
        @JsonProperty("tipo_conta") String tipoConta,
        @JsonProperty("titular") String titular,
        @JsonProperty("documento_titular") String documentoTitular,
        @JsonProperty("tipo_cadastro") String tipoCadastro,
        @JsonProperty("nome") String nome,
        @JsonProperty("cnpj") String cnpj,
        @JsonProperty("email") String email,
        @JsonProperty("telefone") String telefone,
        @JsonProperty("endereco") String endereco,
        @JsonProperty("cidade") String cidade,
        @JsonProperty("estado") String estado,
        @JsonProperty("cep") String cep,
        @JsonProperty("observacoes") String observacoes,
        @JsonProperty("pix") String pix,
        @JsonProperty("formas_compra") String formasCompra,
        @JsonProperty("empresa_cadastrada") Object empresaCadastrada) {}
