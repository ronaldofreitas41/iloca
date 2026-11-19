package br.com.iloca.comercial.common.contratoequipamento;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.math.BigDecimal;

@Serdeable
public record ContratoEquipamentoResponseDTO(
        @JsonProperty("id") Long id,
        @JsonProperty("contrato_id") Long contratoId,
        @JsonProperty("equipamento_id") Long equipamentoId,
        @JsonProperty("origem") String origem,
        @JsonProperty("placa") String placa,
        @JsonProperty("modelo") String modelo,
        @JsonProperty("tipo") String tipo,
        @JsonProperty("valor") BigDecimal valor,
        @JsonProperty("horas") BigDecimal horas,
        @JsonProperty("cobranca") String cobranca,
        @JsonProperty("valor_hora") BigDecimal valorHora,
        @JsonProperty("turno") Integer turno) {}
