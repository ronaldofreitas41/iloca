package br.com.iloca.iam.common.usuario;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

import java.time.LocalDateTime;
import java.util.List;

@Serdeable
public record UsuarioResponseDTO(
        @JsonProperty("id") Long id,
        @JsonProperty("empresa_id") Long empresaId,
        @JsonProperty("nome") String nome,
        @JsonProperty("login") String login,
        @JsonProperty("perfil") String perfil,
        @JsonProperty("permissoes") List<String> permissoes,
        @JsonProperty("ativo") Boolean ativo,
        @JsonProperty("senha_provisoria") Boolean senhaProvisoria,
        @JsonProperty("ultimo_acesso") LocalDateTime ultimoAcesso,
        @JsonProperty("criado_em") LocalDateTime criadoEm,
        /** Só no login e em /auth/me: plano da empresa, funções fora dele e as permissões que elas derrubam. */
        @JsonProperty("plano") String plano,
        @JsonProperty("bloqueios") List<String> bloqueios,
        @JsonProperty("chaves_bloqueadas") List<String> chavesBloqueadas) {}
