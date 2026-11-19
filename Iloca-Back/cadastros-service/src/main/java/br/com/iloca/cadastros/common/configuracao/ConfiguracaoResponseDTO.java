package br.com.iloca.cadastros.common.configuracao;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.time.LocalDateTime;

@Serdeable
public record ConfiguracaoResponseDTO(
        @JsonProperty("id") Long id,
        @JsonProperty("chave") String chave,
        @JsonProperty("valor") String valor,
        @JsonProperty("tipo") String tipo,
        @JsonProperty("criado_em") LocalDateTime criadoEm,
        @JsonProperty("atualizado_em") LocalDateTime atualizadoEm) {}
