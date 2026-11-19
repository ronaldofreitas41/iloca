package br.com.iloca.operacao.common.nf;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Serdeable
public record NfResponseDTO(
        @JsonProperty("id") String id,
        @JsonProperty("numero_nf") String numeroNf,
        @JsonProperty("data_emissao") LocalDate dataEmissao,
        @JsonProperty("fornecedor") String fornecedor,
        @JsonProperty("cnpj") String cnpj,
        @JsonProperty("valor") BigDecimal valor,
        @JsonProperty("vencimento") LocalDate vencimento,
        @JsonProperty("contas_pagar") Boolean contasPagar,
        @JsonProperty("status") String status,
        @JsonProperty("observacao") String observacao,
        @JsonProperty("created_at") LocalDateTime createdAt) {}
