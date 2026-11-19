package br.com.iloca.operacao.common.seguro;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Serdeable
public record SeguroResponseDTO(
        @JsonProperty("id") Long id,
        @JsonProperty("placas") Object placas,
        @JsonProperty("numero") String numero,
        @JsonProperty("seguradora") String seguradora,
        @JsonProperty("numero_apolice") String numeroApolice,
        @JsonProperty("data_inicio") LocalDate dataInicio,
        @JsonProperty("data_fim") LocalDate dataFim,
        @JsonProperty("valor") BigDecimal valor,
        @JsonProperty("franquia") BigDecimal franquia,
        @JsonProperty("status") String status,
        @JsonProperty("observacoes") String observacoes,
        @JsonProperty("criado_em") LocalDateTime criadoEm) {}
