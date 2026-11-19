package br.com.iloca.financeiro.kafka.event;

import io.micronaut.serde.annotation.Serdeable;

import java.util.List;

/** Medições (a própria e as de parceiros dependentes) que voltaram para "aguardando": seus lançamentos devem sair. */
@Serdeable
public record MedicaoRetornadaEventDTO(Long empresaId, List<Long> medicaoIds, boolean removerContaReceber) {}
