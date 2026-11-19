package br.com.iloca.shared.error;

import io.micronaut.serde.annotation.Serdeable;

@Serdeable
public record ErroResponse(String error) {}
