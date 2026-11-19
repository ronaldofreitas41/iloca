package br.com.iloca.comercial.common.propostafrase;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.time.LocalDateTime;

@Serdeable
public record PropostaFraseResponseDTO(
        @JsonProperty("id") Long id,
        @JsonProperty("grupo") String grupo,
        @JsonProperty("texto") String texto,
        @JsonProperty("criado_por") String criadoPor,
        @JsonProperty("criado_em") LocalDateTime criadoEm) {}
