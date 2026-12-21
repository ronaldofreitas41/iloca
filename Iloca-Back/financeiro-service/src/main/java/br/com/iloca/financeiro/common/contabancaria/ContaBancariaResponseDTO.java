package br.com.iloca.financeiro.common.contabancaria;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Serdeable
public record ContaBancariaResponseDTO(
        @JsonProperty("id") Long id,
        @JsonProperty("banco") String banco,
        @JsonProperty("nome") String nome,
        @JsonProperty("conta") String conta,
        @JsonProperty("tipo") String tipo,
        @JsonProperty("saldo") BigDecimal saldo,
        @JsonProperty("saldo_polpanca") BigDecimal saldoPolpanca,
        @JsonProperty("fluxo") Boolean fluxo,
        @JsonProperty("criado_em") LocalDateTime criadoEm,
        @JsonProperty("atualizado_em") LocalDateTime atualizadoEm,
        @JsonProperty("agencia") String agencia) {}
