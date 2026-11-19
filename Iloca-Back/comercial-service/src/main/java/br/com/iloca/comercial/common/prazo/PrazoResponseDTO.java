package br.com.iloca.comercial.common.prazo;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.time.LocalDateTime;

@Serdeable
public record PrazoResponseDTO(
        @JsonProperty("id") Long id,
        @JsonProperty("nome") String nome,
        @JsonProperty("quantidade_dias") Integer quantidadeDias,
        @JsonProperty("tipo") String tipo,
        @JsonProperty("ativo") Boolean ativo,
        @JsonProperty("criado_em") LocalDateTime criadoEm) {}
