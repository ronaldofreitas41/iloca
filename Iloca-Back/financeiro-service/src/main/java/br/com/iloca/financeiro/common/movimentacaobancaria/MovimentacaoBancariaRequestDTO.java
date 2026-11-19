package br.com.iloca.financeiro.common.movimentacaobancaria;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** Corpo de criação/edição. Campos ausentes não alteram o registro; empresa_id nunca é aceito do cliente. */
@Serdeable
public record MovimentacaoBancariaRequestDTO(
        @JsonProperty("saldo_anterior") Object saldoAnterior,
        @JsonProperty("saldo_novo") Object saldoNovo,
        @JsonProperty("ref_tipo") String refTipo,
        @JsonProperty("ref_id") String refId,
        @JsonProperty("data") Object data,
        @JsonProperty("funcionario") String funcionario,
        @JsonProperty("usuario") String usuario,
        @JsonProperty("tipo") String tipo,
        @JsonProperty("valor") Object valor,
        @JsonProperty("motivo") String motivo,
        @JsonProperty("conta_id") Object contaId) {}
