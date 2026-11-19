package br.com.iloca.cadastros.common.checklistitem;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.time.LocalDateTime;

@Serdeable
public record ChecklistItemResponseDTO(
        @JsonProperty("id") String id,
        @JsonProperty("checklist_id") String checklistId,
        @JsonProperty("texto") String texto,
        @JsonProperty("created_at") LocalDateTime createdAt) {}
