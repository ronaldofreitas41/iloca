package br.com.iloca.financeiro.common.prejuizo;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Serdeable
public record PrejuizoResponseDTO(
        @JsonProperty("id") Long id,
        @JsonProperty("conta_receber_id") String contaReceberId,
        @JsonProperty("cliente") String cliente,
        @JsonProperty("vencimento_original") LocalDate vencimentoOriginal,
        @JsonProperty("negociado_em") LocalDateTime negociadoEm,
        @JsonProperty("numero") String numero,
        @JsonProperty("equipamento_id") Long equipamentoId,
        @JsonProperty("funcionario_id") Long funcionarioId,
        @JsonProperty("data") LocalDate data,
        @JsonProperty("descricao") String descricao,
        @JsonProperty("valor") BigDecimal valor,
        @JsonProperty("status") String status,
        @JsonProperty("observacoes") String observacoes,
        @JsonProperty("criado_em") LocalDateTime criadoEm) {}
