package br.com.iloca.iam.common.usuario;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

import java.util.List;

/** empresa_id não existe aqui de propósito: a empresa do usuário vem do JWT do ADMIN. */
@Serdeable
public record UsuarioRequestDTO(
        @JsonProperty("nome") String nome,
        @JsonProperty("login") String login,
        @JsonProperty("senha") String senha,
        @JsonProperty("perfil") String perfil,
        @JsonProperty("permissoes") List<String> permissoes,
        @JsonProperty("ativo") Boolean ativo) {}
