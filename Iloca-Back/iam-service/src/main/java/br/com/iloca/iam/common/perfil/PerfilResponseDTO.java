package br.com.iloca.iam.common.perfil;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

import java.util.List;

@Serdeable
public record PerfilResponseDTO(
        @JsonProperty("id") Long id,
        @JsonProperty("nome") String nome,
        @JsonProperty("descricao") String descricao,
        @JsonProperty("permissoes") List<String> permissoes) {}
