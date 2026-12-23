package br.com.iloca.operacao.common.mecanico;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

@Serdeable
public record RespostaMecanicoDTO(@JsonProperty("resposta") String resposta, @JsonProperty("restantes_hoje") int restantesHoje) {

    @Serdeable
    public record Situacao(@JsonProperty("configurado") boolean configurado, @JsonProperty("restantes_hoje") int restantesHoje) {}
}
