package br.com.iloca.cadastros.common.pneupendencia;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.time.LocalDateTime;

@Serdeable
public record PneuPendenciaResponseDTO(
        @JsonProperty("id") Long id,
        @JsonProperty("os_id") String osId,
        @JsonProperty("os_num") String osNum,
        @JsonProperty("placa") String placa,
        @JsonProperty("pneu_saida_id") String pneuSaidaId,
        @JsonProperty("status") String status,
        @JsonProperty("pneu_entrada_id") String pneuEntradaId,
        @JsonProperty("criado_em") LocalDateTime criadoEm,
        @JsonProperty("concluido_em") LocalDateTime concluidoEm) {}
