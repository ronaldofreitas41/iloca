package br.com.iloca.operacao.common.plano;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

@Serdeable
public record AdiarPlanoRequestDTO(@JsonProperty("dias") Object dias) {}
