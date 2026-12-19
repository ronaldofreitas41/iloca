package br.com.iloca.financeiro.common.ajudamotorista;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** Corpo de criação/edição. Campos ausentes não alteram o registro; empresa_id nunca é aceito do cliente. */
@Serdeable
public record AjudaMotoristaRequestDTO(
        @JsonProperty("numero") String numero,
        @JsonProperty("pix") String pix,
        @JsonProperty("agencia") String agencia,
        @JsonProperty("conta") String conta,
        @JsonProperty("valor") Object valor,
        @JsonProperty("observacoes") String observacoes,
        @JsonProperty("criado_em") Object criadoEm,
        @JsonProperty("confirma_user") String confirmaUser,
        @JsonProperty("empresa") String empresa,
        @JsonProperty("motorista") String motorista,
        @JsonProperty("telefone") String telefone,
        @JsonProperty("data") Object data,
        @JsonProperty("forma_pagamento") String formaPagamento,
        @JsonProperty("placa") String placa,
        @JsonProperty("despesa_id") Object despesaId,
        @JsonProperty("meses_tratados") String mesesTratados,
        @JsonProperty("recorrente") Object recorrente,
        @JsonProperty("tipo") String tipo,
        @JsonProperty("ativo") Boolean ativo) {}
