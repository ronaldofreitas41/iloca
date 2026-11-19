package br.com.iloca.auditoria.common.auditoria;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

import java.time.LocalDateTime;

@Serdeable
public record AuditoriaResponseDTO(
        @JsonProperty("id") Long id,
        @JsonProperty("empresa_id") Long empresaId,
        @JsonProperty("usuario_id") Long usuarioId,
        @JsonProperty("usuario_nome") String usuarioNome,
        @JsonProperty("acao") String acao,
        @JsonProperty("modulo") String modulo,
        @JsonProperty("registro_id") String registroId,
        @JsonProperty("descricao") String descricao,
        @JsonProperty("criado_em") LocalDateTime criadoEm) {}
