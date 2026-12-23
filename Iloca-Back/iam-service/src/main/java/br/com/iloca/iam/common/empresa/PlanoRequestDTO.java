package br.com.iloca.iam.common.empresa;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

import java.util.List;

@Serdeable
public record PlanoRequestDTO(
        @JsonProperty("nome") String nome,
        @JsonProperty("usuarios_inclusos") Integer usuariosInclusos,
        @JsonProperty("funcoes") List<String> funcoes) {}
