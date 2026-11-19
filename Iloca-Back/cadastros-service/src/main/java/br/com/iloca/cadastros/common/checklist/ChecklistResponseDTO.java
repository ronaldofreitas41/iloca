package br.com.iloca.cadastros.common.checklist;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.time.LocalDateTime;

@Serdeable
public record ChecklistResponseDTO(
        @JsonProperty("id") String id,
        @JsonProperty("nome") String nome,
        @JsonProperty("categoria") String categoria,
        @JsonProperty("created_at") LocalDateTime createdAt) {}
