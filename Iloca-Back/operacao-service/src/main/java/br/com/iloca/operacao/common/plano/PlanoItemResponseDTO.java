package br.com.iloca.operacao.common.plano;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.math.BigDecimal;
import java.time.LocalDate;

/** base* = leitura inicial; ultima* = base em uso (última OS, ou a inicial); falta* <= 0 significa vencido. */
@Serdeable
public record PlanoItemResponseDTO(
        @JsonProperty("id") Long id,
        @JsonProperty("equipamentoId") Long equipamentoId,
        @JsonProperty("nome") String nome,
        @JsonProperty("intervaloKm") BigDecimal intervaloKm,
        @JsonProperty("intervaloHr") BigDecimal intervaloHr,
        @JsonProperty("baseKm") BigDecimal baseKm,
        @JsonProperty("baseHr") BigDecimal baseHr,
        @JsonProperty("ultimaKm") BigDecimal ultimaKm,
        @JsonProperty("ultimaHr") BigDecimal ultimaHr,
        @JsonProperty("ultimaData") LocalDate ultimaData,
        @JsonProperty("ultimaOs") String ultimaOs,
        @JsonProperty("faltaKm") BigDecimal faltaKm,
        @JsonProperty("faltaHr") BigDecimal faltaHr,
        @JsonProperty("vencido") boolean vencido,
        @JsonProperty("adiado") boolean adiado,
        @JsonProperty("adiadoAte") LocalDate adiadoAte,
        @JsonProperty("adiadoPor") String adiadoPor,
        @JsonProperty("adiavel") boolean adiavel) {}
