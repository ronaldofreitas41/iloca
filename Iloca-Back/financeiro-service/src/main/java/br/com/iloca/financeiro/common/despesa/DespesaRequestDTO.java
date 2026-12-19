package br.com.iloca.financeiro.common.despesa;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** Corpo de criação/edição. Campos ausentes não alteram o registro; empresa_id nunca é aceito do cliente. */
@Serdeable
public record DespesaRequestDTO(
        @JsonProperty("valor_pago") Object valorPago,
        @JsonProperty("medicao_id") Object medicaoId,
        @JsonProperty("grupo_parcela") String grupoParcela,
        @JsonProperty("parcela_num") Object parcelaNum,
        @JsonProperty("parcela_total") Object parcelaTotal,
        @JsonProperty("origem") String origem,
        @JsonProperty("descricao") String descricao,
        @JsonProperty("categoria") String categoria,
        @JsonProperty("fornecedor") String fornecedor,
        @JsonProperty("data_competencia") Object dataCompetencia,
        @JsonProperty("data_vencimento") Object dataVencimento,
        @JsonProperty("data_pagamento") Object dataPagamento,
        @JsonProperty("valor") Object valor,
        @JsonProperty("status_disp") String statusDisp,
        @JsonProperty("observacoes") String observacoes,
        @JsonProperty("criado_em") Object criadoEm,
        @JsonProperty("atualizado_em") Object atualizadoEm,
        @JsonProperty("conta_banco_id") String contaBancoId,
        @JsonProperty("conta_banco") String contaBanco,
        @JsonProperty("placa") String placa,
        @JsonProperty("antigo") Object antigo,
        @JsonProperty("num_desp") String numDesp,
        @JsonProperty("os_id") String osId,
        @JsonProperty("os_item_id") String osItemId,
        @JsonProperty("rateio") java.util.List<RateioItem> rateio) {}
