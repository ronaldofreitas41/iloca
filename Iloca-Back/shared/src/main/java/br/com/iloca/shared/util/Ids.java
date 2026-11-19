package br.com.iloca.shared.util;

import java.util.UUID;

public final class Ids {
    private Ids() {}

    /** Id textual de 20 caracteres, o mesmo formato das tabelas com id string. */
    public static String novo() {
        return UUID.randomUUID().toString().replace("-", "").substring(0, 20);
    }
}
