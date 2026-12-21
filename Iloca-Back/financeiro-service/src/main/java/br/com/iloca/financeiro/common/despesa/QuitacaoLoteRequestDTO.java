package br.com.iloca.financeiro.common.despesa;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

import java.util.List;

/**
 * Quitação de várias despesas de uma vez (ex.: as 30 parcelas de uma placa).
 * valor_pago é o total efetivamente pago, que pode ser menor que a soma das contas (desconto na quitação).
 */
@Serdeable
public record QuitacaoLoteRequestDTO(
        @JsonProperty("ids") List<Object> ids,
        @JsonProperty("conta_banco_id") Object contaBancoId,
        @JsonProperty("valor_pago") Object valorPago,
        @JsonProperty("data_pagamento") Object dataPagamento) {}
