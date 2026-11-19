package br.com.iloca.operacao.common.nf;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** Corpo de criação/edição. Campos ausentes não alteram o registro; empresa_id nunca é aceito do cliente. */
@Serdeable
public record NfRequestDTO(
        @JsonProperty("numero_nf") String numeroNf,
        @JsonProperty("data_emissao") Object dataEmissao,
        @JsonProperty("fornecedor") String fornecedor,
        @JsonProperty("cnpj") String cnpj,
        @JsonProperty("valor") Object valor,
        @JsonProperty("vencimento") Object vencimento,
        @JsonProperty("contas_pagar") Object contasPagar,
        @JsonProperty("status") String status,
        @JsonProperty("observacao") String observacao,
        @JsonProperty("created_at") Object createdAt) {}
