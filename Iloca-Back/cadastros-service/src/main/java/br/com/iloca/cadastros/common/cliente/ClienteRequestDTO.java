package br.com.iloca.cadastros.common.cliente;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** Corpo de criação/edição. Campos ausentes não alteram o registro; empresa_id nunca é aceito do cliente. */
@Serdeable
public record ClienteRequestDTO(
        @JsonProperty("nome") String nome,
        @JsonProperty("cpf_cnpj") String cpfCnpj,
        @JsonProperty("email") String email,
        @JsonProperty("telefone") String telefone,
        @JsonProperty("endereco") String endereco,
        @JsonProperty("cidade") String cidade,
        @JsonProperty("estado") String estado,
        @JsonProperty("cep") String cep,
        @JsonProperty("observacoes") String observacoes,
        @JsonProperty("criado_em") Object criadoEm,
        @JsonProperty("atualizado_em") Object atualizadoEm,
        @JsonProperty("obra") String obra) {}
