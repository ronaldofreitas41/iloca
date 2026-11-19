package br.com.iloca.cadastros.common.pneu;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Serdeable
public record PneuResponseDTO(
        @JsonProperty("id") String id,
        @JsonProperty("codigo") String codigo,
        @JsonProperty("pct_borracha") Integer pctBorracha,
        @JsonProperty("reformas") Integer reformas,
        @JsonProperty("situacao") String situacao,
        @JsonProperty("placa") String placa,
        @JsonProperty("numero") String numero,
        @JsonProperty("marca") String marca,
        @JsonProperty("modelo") String modelo,
        @JsonProperty("medida") String medida,
        @JsonProperty("dot") String dot,
        @JsonProperty("numero_serie") String numeroSerie,
        @JsonProperty("condicao") String condicao,
        @JsonProperty("valor") String valor,
        @JsonProperty("data") LocalDate data,
        @JsonProperty("observacao") String observacao,
        @JsonProperty("status") String status,
        @JsonProperty("local") String local,
        @JsonProperty("reformadora") String reformadora,
        @JsonProperty("data_saida") LocalDate dataSaida,
        @JsonProperty("previsao_retorno") LocalDate previsaoRetorno,
        @JsonProperty("saiu_reforma") Boolean saiuReforma,
        @JsonProperty("created_at") LocalDateTime createdAt) {}
