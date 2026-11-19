package br.com.iloca.shared.util;

import io.micronaut.serde.ObjectMapper;
import jakarta.inject.Singleton;

import java.io.IOException;

/** Colunas JSON ficam em TEXT; na API viram objeto/lista. */
@Singleton
public class Json {

    private final ObjectMapper mapper;

    public Json(ObjectMapper mapper) {
        this.mapper = mapper;
    }

    public String paraTexto(Object valor) {
        if (valor == null) return null;
        try {
            return mapper.writeValueAsString(valor);
        } catch (IOException e) {
            throw new IllegalArgumentException("JSON inválido", e);
        }
    }

    public Object paraObjeto(String texto) {
        if (texto == null || texto.isBlank()) return null;
        try {
            return mapper.readValue(texto, Object.class);
        } catch (IOException e) {
            return null;
        }
    }
}
