package br.com.iloca.comercial.common.tabelapreco;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Serdeable
public record TabelaPrecoResponseDTO(
        @JsonProperty("id") Long id,
        @JsonProperty("nome") String nome,
        @JsonProperty("descricao") String descricao,
        @JsonProperty("valor") BigDecimal valor,
        @JsonProperty("ativo") Boolean ativo,
        @JsonProperty("criado_em") LocalDateTime criadoEm,
        @JsonProperty("atualizado_em") LocalDateTime atualizadoEm) {}
