package br.com.iloca.financeiro.common.contabancaria;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** Corpo de criação/edição. Campos ausentes não alteram o registro; empresa_id nunca é aceito do cliente. */
@Serdeable
public record ContaBancariaRequestDTO(
        @JsonProperty("banco") String banco,
        @JsonProperty("nome") String nome,
        @JsonProperty("conta") String conta,
        @JsonProperty("tipo") String tipo,
        @JsonProperty("saldo") Object saldo,
        @JsonProperty("saldo_polpanca") Object saldoPolpanca,
        @JsonProperty("fluxo") Object fluxo,
        @JsonProperty("criado_em") Object criadoEm,
        @JsonProperty("atualizado_em") Object atualizadoEm,
        @JsonProperty("agencia") String agencia) {}
