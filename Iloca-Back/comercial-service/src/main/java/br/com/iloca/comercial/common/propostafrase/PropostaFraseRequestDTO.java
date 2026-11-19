package br.com.iloca.comercial.common.propostafrase;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** Corpo de criação/edição. Campos ausentes não alteram o registro; empresa_id nunca é aceito do cliente. */
@Serdeable
public record PropostaFraseRequestDTO(
        @JsonProperty("grupo") String grupo,
        @JsonProperty("texto") String texto,
        @JsonProperty("criado_por") String criadoPor,
        @JsonProperty("criado_em") Object criadoEm) {}
