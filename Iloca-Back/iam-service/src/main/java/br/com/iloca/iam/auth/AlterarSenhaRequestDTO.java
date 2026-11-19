package br.com.iloca.iam.auth;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

@Serdeable
public record AlterarSenhaRequestDTO(
        @JsonProperty("senha_atual") String senhaAtual,
        @JsonProperty("nova_senha") String novaSenha) {}
