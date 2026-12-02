package br.com.iloca.cadastros.common.equipamentofoto;

import io.micronaut.serde.annotation.Serdeable;

/** { "fotos": { "frente": "data:image/...", "traseira": null } }: nulo remove a posição. */
@Serdeable
public record FotosRequestDTO(Object fotos) {}
