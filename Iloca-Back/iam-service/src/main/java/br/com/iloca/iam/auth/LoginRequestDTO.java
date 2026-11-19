package br.com.iloca.iam.auth;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

@Serdeable
public record LoginRequestDTO(@JsonProperty("login") String login, @JsonProperty("senha") String senha) {}
