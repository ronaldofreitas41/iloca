package br.com.iloca.cadastros.common.pneu;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** Corpo de criação/edição. Campos ausentes não alteram o registro; empresa_id nunca é aceito do cliente. */
@Serdeable
public record PneuRequestDTO(
        @JsonProperty("codigo") String codigo,
        @JsonProperty("pct_borracha") Object pctBorracha,
        @JsonProperty("reformas") Object reformas,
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
        @JsonProperty("data") Object data,
        @JsonProperty("observacao") String observacao,
        @JsonProperty("status") String status,
        @JsonProperty("local") String local,
        @JsonProperty("reformadora") String reformadora,
        @JsonProperty("data_saida") Object dataSaida,
        @JsonProperty("previsao_retorno") Object previsaoRetorno,
        @JsonProperty("saiu_reforma") Object saiuReforma,
        @JsonProperty("created_at") Object createdAt) {}
