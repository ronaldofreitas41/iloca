package br.com.iloca.shared.util;

import java.time.LocalDate;
import java.time.ZoneId;

/** "Hoje" no fuso do sistema (o mesmo da sessão que vale até 00:00): evita virar o dia pelo relógio do servidor. */
public final class Hoje {
    private static final ZoneId FUSO = ZoneId.of(System.getenv().getOrDefault("JWT_FUSO", "America/Sao_Paulo"));

    private Hoje() {}

    public static LocalDate data() {
        return LocalDate.now(FUSO);
    }
}
