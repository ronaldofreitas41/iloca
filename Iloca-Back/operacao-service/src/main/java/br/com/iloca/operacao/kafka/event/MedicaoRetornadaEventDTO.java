package br.com.iloca.operacao.kafka.event;

import io.micronaut.serde.annotation.Serdeable;

import java.util.List;

@Serdeable
public record MedicaoRetornadaEventDTO(Long empresaId, List<Long> medicaoIds, boolean removerContaReceber) {}
