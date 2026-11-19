package br.com.iloca.financeiro.common.acao;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

import java.util.List;

/** Corpo comum das ações: { "acao": "...", ...campos da ação }. Valores numéricos/datas chegam como texto ou número. */
@Serdeable
public record AcaoFinanceiraRequestDTO(
        @JsonProperty("acao") String acao,
        @JsonProperty("conta_banco_id") Object contaBancoId,
        @JsonProperty("valor_pago") Object valorPago,
        @JsonProperty("data_pagamento") Object dataPagamento,
        @JsonProperty("data_recebimento") Object dataRecebimento,
        @JsonProperty("nova_data") Object novaData,
        @JsonProperty("motivo") String motivo,
        @JsonProperty("novo_saldo") Object novoSaldo,
        @JsonProperty("senha") String senha,
        @JsonProperty("parcelas") List<ParcelaDTO> parcelas) {

    @Serdeable
    public record ParcelaDTO(
            @JsonProperty("valor") Object valor,
            @JsonProperty("data_vencimento") Object dataVencimento) {}
}
