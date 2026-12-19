package br.com.iloca.financeiro.common.despesa;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Serdeable
public record DespesaResponseDTO(
        @JsonProperty("id") Long id,
        @JsonProperty("valor_pago") BigDecimal valorPago,
        @JsonProperty("medicao_id") Long medicaoId,
        @JsonProperty("grupo_parcela") String grupoParcela,
        @JsonProperty("parcela_num") Integer parcelaNum,
        @JsonProperty("parcela_total") Integer parcelaTotal,
        @JsonProperty("origem") String origem,
        @JsonProperty("descricao") String descricao,
        @JsonProperty("categoria") String categoria,
        @JsonProperty("fornecedor") String fornecedor,
        @JsonProperty("data_competencia") LocalDate dataCompetencia,
        @JsonProperty("data_vencimento") LocalDate dataVencimento,
        @JsonProperty("data_pagamento") LocalDate dataPagamento,
        @JsonProperty("valor") BigDecimal valor,
        @JsonProperty("status_disp") String statusDisp,
        @JsonProperty("observacoes") String observacoes,
        @JsonProperty("criado_em") LocalDateTime criadoEm,
        @JsonProperty("atualizado_em") LocalDateTime atualizadoEm,
        @JsonProperty("conta_banco_id") String contaBancoId,
        @JsonProperty("conta_banco") String contaBanco,
        @JsonProperty("placa") String placa,
        @JsonProperty("antigo") Boolean antigo,
        @JsonProperty("num_desp") String numDesp,
        @JsonProperty("os_id") String osId,
        @JsonProperty("os_item_id") String osItemId,
        @JsonProperty("rateio") java.util.List<RateioItem> rateio) {}
