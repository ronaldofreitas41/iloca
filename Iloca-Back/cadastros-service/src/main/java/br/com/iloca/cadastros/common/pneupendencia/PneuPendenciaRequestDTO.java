package br.com.iloca.cadastros.common.pneupendencia;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** Corpo de criação/edição. Campos ausentes não alteram o registro; empresa_id nunca é aceito do cliente. */
@Serdeable
public record PneuPendenciaRequestDTO(
        @JsonProperty("os_id") String osId,
        @JsonProperty("os_num") String osNum,
        @JsonProperty("placa") String placa,
        @JsonProperty("pneu_saida_id") String pneuSaidaId,
        @JsonProperty("status") String status,
        @JsonProperty("pneu_entrada_id") String pneuEntradaId,
        @JsonProperty("criado_em") Object criadoEm,
        @JsonProperty("concluido_em") Object concluidoEm) {}
