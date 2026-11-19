package br.com.iloca.cadastros.common.equipamentofoto;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

@Serdeable
public record EquipamentoFotoResponseDTO(
        @JsonProperty("id") Long id,
        @JsonProperty("equipamento_id") Long equipamentoId,
        @JsonProperty("posicao") String posicao,
        @JsonProperty("imagem") String imagem) {}
