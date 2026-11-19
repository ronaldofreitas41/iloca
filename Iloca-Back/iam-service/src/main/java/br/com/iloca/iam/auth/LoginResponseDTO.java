package br.com.iloca.iam.auth;

import br.com.iloca.iam.common.usuario.UsuarioResponseDTO;
import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** Mesmo formato do login anterior. */
@Serdeable
public record LoginResponseDTO(
        @JsonProperty("success") boolean success,
        @JsonProperty("message") String message,
        @JsonProperty("token") String token,
        @JsonProperty("expiresIn") String expiresIn,
        @JsonProperty("expiresAt") String expiresAt,
        @JsonProperty("usuario") UsuarioResponseDTO usuario) {}
