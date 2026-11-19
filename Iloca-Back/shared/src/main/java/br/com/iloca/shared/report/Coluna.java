package br.com.iloca.shared.report;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** Coluna de um relatório. tipo: texto | moeda | numero | data. */
@Serdeable
public record Coluna(
        @JsonProperty("chave") String chave,
        @JsonProperty("rotulo") String rotulo,
        @JsonProperty("tipo") String tipo) {}
