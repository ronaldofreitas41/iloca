package br.com.iloca.cadastros.common.pneuhistorico;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.time.LocalDateTime;

@Serdeable
public record PneuHistoricoResponseDTO(
        @JsonProperty("id") Long id,
        @JsonProperty("pneu_id") String pneuId,
        @JsonProperty("tipo") String tipo,
        @JsonProperty("data") LocalDateTime data,
        @JsonProperty("descricao") String descricao,
        @JsonProperty("usuario") String usuario,
        @JsonProperty("placa") String placa,
        @JsonProperty("os_id") String osId,
        @JsonProperty("romaneio_id") Long romaneioId) {}
