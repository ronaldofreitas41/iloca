package br.com.iloca.financeiro.common.ajudamotorista;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Serdeable
public record AjudaMotoristaResponseDTO(
        @JsonProperty("id") Long id,
        @JsonProperty("numero") String numero,
        @JsonProperty("pix") String pix,
        @JsonProperty("agencia") String agencia,
        @JsonProperty("conta") String conta,
        @JsonProperty("valor") BigDecimal valor,
        @JsonProperty("observacoes") String observacoes,
        @JsonProperty("criado_em") LocalDateTime criadoEm,
        @JsonProperty("confirma_user") String confirmaUser,
        @JsonProperty("empresa") String empresa,
        @JsonProperty("motorista") String motorista,
        @JsonProperty("telefone") String telefone,
        @JsonProperty("data") LocalDateTime data,
        @JsonProperty("forma_pagamento") String formaPagamento,
        @JsonProperty("placa") String placa,
        @JsonProperty("despesa_id") Long despesaId,
        @JsonProperty("meses_tratados") String mesesTratados,
        @JsonProperty("recorrente") Integer recorrente,
        @JsonProperty("tipo") String tipo,
        /** false quando o usuário não pode ver valores/telefone/dados de pagamento deste corretor (vêm nulos). */
        @JsonProperty("valores_visiveis") boolean valoresVisiveis,
        @JsonProperty("ativo") boolean ativo) {}
