package br.com.iloca.shared.kafka;

import io.micronaut.serde.annotation.Serdeable;

import java.time.Instant;

/** Evento de auditoria publicado por todos os serviços e consumido pelo auditoria-service. */
@Serdeable
public record AuditoriaEventDTO(
        Long empresaId,
        Long usuarioId,
        String usuarioNome,
        String acao,
        String modulo,
        String registroId,
        String descricao,
        Instant ocorridoEm) {}
