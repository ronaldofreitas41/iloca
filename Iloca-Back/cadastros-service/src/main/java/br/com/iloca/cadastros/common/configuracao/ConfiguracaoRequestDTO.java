package br.com.iloca.cadastros.common.configuracao;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** Corpo de criação/edição. Campos ausentes não alteram o registro; empresa_id nunca é aceito do cliente. */
@Serdeable
public record ConfiguracaoRequestDTO(
        @JsonProperty("chave") String chave,
        @JsonProperty("valor") String valor,
        @JsonProperty("tipo") String tipo,
        @JsonProperty("criado_em") Object criadoEm,
        @JsonProperty("atualizado_em") Object atualizadoEm) {}
