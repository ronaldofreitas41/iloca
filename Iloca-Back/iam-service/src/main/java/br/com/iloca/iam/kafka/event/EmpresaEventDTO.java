package br.com.iloca.iam.kafka.event;

import io.micronaut.serde.annotation.Serdeable;

import java.time.Instant;

@Serdeable
public record EmpresaEventDTO(String tipo, Long empresaId, String nome, boolean ativo, Instant ocorridoEm) {}
