package br.com.iloca.cadastros.common.romaneio;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Serdeable
public record RomaneioResponseDTO(
        @JsonProperty("id") Long id,
        @JsonProperty("numero") String numero,
        @JsonProperty("reformadora") String reformadora,
        @JsonProperty("data_saida") LocalDate dataSaida,
        @JsonProperty("previsao_retorno") LocalDate previsaoRetorno,
        @JsonProperty("status") String status,
        @JsonProperty("observacoes") String observacoes,
        @JsonProperty("criado_por") String criadoPor,
        @JsonProperty("criado_em") LocalDateTime criadoEm,
        @JsonProperty("retornado_em") LocalDateTime retornadoEm) {}
