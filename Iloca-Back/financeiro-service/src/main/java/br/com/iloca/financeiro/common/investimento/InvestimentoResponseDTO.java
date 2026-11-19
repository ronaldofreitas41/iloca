package br.com.iloca.financeiro.common.investimento;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Serdeable
public record InvestimentoResponseDTO(
        @JsonProperty("id") Long id,
        @JsonProperty("empresa_emitente_id") Long empresaEmitenteId,
        @JsonProperty("descricao") String descricao,
        @JsonProperty("tipo") String tipo,
        @JsonProperty("data_inicio") LocalDate dataInicio,
        @JsonProperty("data_fim") LocalDate dataFim,
        @JsonProperty("valor_total") BigDecimal valorTotal,
        @JsonProperty("valor_pago") BigDecimal valorPago,
        @JsonProperty("valor_pendente") BigDecimal valorPendente,
        @JsonProperty("status") String status,
        @JsonProperty("observacoes") String observacoes,
        @JsonProperty("criado_em") LocalDateTime criadoEm) {}
