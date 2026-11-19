package br.com.iloca.shared.crud;

import io.micronaut.serde.annotation.Serdeable;

import java.util.List;

/** Mesmo envelope da API anterior: lista em "data" e o número da página em "page". */
@Serdeable
public record Pagina<T>(List<T> data, int page) {}
