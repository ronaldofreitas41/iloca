package br.com.iloca.cadastros.common.pneuhistorico;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** Corpo de criação/edição. Campos ausentes não alteram o registro; empresa_id nunca é aceito do cliente. */
@Serdeable
public record PneuHistoricoRequestDTO(
        @JsonProperty("pneu_id") String pneuId,
        @JsonProperty("tipo") String tipo,
        @JsonProperty("data") Object data,
        @JsonProperty("descricao") String descricao,
        @JsonProperty("usuario") String usuario,
        @JsonProperty("placa") String placa,
        @JsonProperty("os_id") String osId,
        @JsonProperty("romaneio_id") Object romaneioId) {}
