package br.com.iloca.financeiro.common.despesa;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

import java.math.BigDecimal;

/** Parte de uma despesa que pertence a uma placa. */
@Serdeable
public record RateioItem(@JsonProperty("placa") String placa, @JsonProperty("valor") BigDecimal valor) {}
