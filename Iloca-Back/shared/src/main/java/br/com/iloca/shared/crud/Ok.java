package br.com.iloca.shared.crud;

import io.micronaut.serde.annotation.Serdeable;

@Serdeable
public record Ok(boolean ok) {
    public static Ok sim() {
        return new Ok(true);
    }
}
