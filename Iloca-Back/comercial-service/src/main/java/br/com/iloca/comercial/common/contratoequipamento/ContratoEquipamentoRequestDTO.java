package br.com.iloca.comercial.common.contratoequipamento;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** Corpo de criação/edição. Campos ausentes não alteram o registro; empresa_id nunca é aceito do cliente. */
@Serdeable
public record ContratoEquipamentoRequestDTO(
        @JsonProperty("contrato_id") Object contratoId,
        @JsonProperty("equipamento_id") Object equipamentoId,
        @JsonProperty("origem") String origem,
        @JsonProperty("placa") String placa,
        @JsonProperty("modelo") String modelo,
        @JsonProperty("tipo") String tipo,
        @JsonProperty("valor") Object valor,
        @JsonProperty("horas") Object horas,
        @JsonProperty("cobranca") String cobranca,
        @JsonProperty("valor_hora") Object valorHora,
        @JsonProperty("turno") Object turno) {}
