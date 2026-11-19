package br.com.iloca.comercial.common.tabelapreco;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** Corpo de criação/edição. Campos ausentes não alteram o registro; empresa_id nunca é aceito do cliente. */
@Serdeable
public record TabelaPrecoRequestDTO(
        @JsonProperty("nome") String nome,
        @JsonProperty("descricao") String descricao,
        @JsonProperty("valor") Object valor,
        @JsonProperty("ativo") Object ativo,
        @JsonProperty("criado_em") Object criadoEm,
        @JsonProperty("atualizado_em") Object atualizadoEm) {}
