package br.com.iloca.cadastros.common.checklist;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** Corpo de criação/edição. Campos ausentes não alteram o registro; empresa_id nunca é aceito do cliente. */
@Serdeable
public record ChecklistRequestDTO(
        @JsonProperty("nome") String nome,
        @JsonProperty("categoria") String categoria,
        @JsonProperty("created_at") Object createdAt) {}
