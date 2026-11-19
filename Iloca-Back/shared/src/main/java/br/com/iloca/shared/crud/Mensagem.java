package br.com.iloca.shared.crud;

import io.micronaut.serde.annotation.Serdeable;

@Serdeable
public record Mensagem(String message) {}
