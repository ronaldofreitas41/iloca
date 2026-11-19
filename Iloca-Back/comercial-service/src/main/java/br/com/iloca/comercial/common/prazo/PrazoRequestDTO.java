package br.com.iloca.comercial.common.prazo;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** Corpo de criação/edição. Campos ausentes não alteram o registro; empresa_id nunca é aceito do cliente. */
@Serdeable
public record PrazoRequestDTO(
        @JsonProperty("nome") String nome,
        @JsonProperty("quantidade_dias") Object quantidadeDias,
        @JsonProperty("tipo") String tipo,
        @JsonProperty("ativo") Object ativo,
        @JsonProperty("criado_em") Object criadoEm) {}
