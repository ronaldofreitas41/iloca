package br.com.iloca.cadastros.common.equipamentofoto;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** Corpo de criação/edição. Campos ausentes não alteram o registro; empresa_id nunca é aceito do cliente. */
@Serdeable
public record EquipamentoFotoRequestDTO(
        @JsonProperty("equipamento_id") Object equipamentoId,
        @JsonProperty("posicao") String posicao,
        @JsonProperty("imagem") String imagem) {}
