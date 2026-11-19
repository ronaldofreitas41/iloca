package br.com.iloca.cadastros.common.checklistitem;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** Corpo de criação/edição. Campos ausentes não alteram o registro; empresa_id nunca é aceito do cliente. */
@Serdeable
public record ChecklistItemRequestDTO(
        @JsonProperty("checklist_id") String checklistId,
        @JsonProperty("texto") String texto,
        @JsonProperty("created_at") Object createdAt) {}
