package br.com.iloca.cadastros.common.cliente;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.time.LocalDateTime;

@Serdeable
public record ClienteResponseDTO(
        @JsonProperty("id") Long id,
        @JsonProperty("nome") String nome,
        @JsonProperty("cpf_cnpj") String cpfCnpj,
        @JsonProperty("email") String email,
        @JsonProperty("telefone") String telefone,
        @JsonProperty("endereco") String endereco,
        @JsonProperty("cidade") String cidade,
        @JsonProperty("estado") String estado,
        @JsonProperty("cep") String cep,
        @JsonProperty("observacoes") String observacoes,
        @JsonProperty("criado_em") LocalDateTime criadoEm,
        @JsonProperty("atualizado_em") LocalDateTime atualizadoEm,
        @JsonProperty("obra") String obra) {}
