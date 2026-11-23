package br.com.iloca.auditoria.common.auditoria;

import io.micronaut.serde.annotation.Serdeable;

import java.time.LocalDateTime;

/** Quem criou e quem alterou por último um registro (derivado da trilha de auditoria). */
@Serdeable
public record AutoriaDTO(String registroId, String criadoPor, LocalDateTime criadoEm,
                         String alteradoPor, LocalDateTime alteradoEm) {}
