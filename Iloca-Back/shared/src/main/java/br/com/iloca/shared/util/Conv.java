package br.com.iloca.shared.util;

import br.com.iloca.shared.error.ApiException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;

/** Conversões tolerantes dos valores do request (o front envia número/data como texto ou vazio). */
public final class Conv {
    private Conv() {}

    private static String texto(Object v) {
        if (v == null) return null;
        String s = String.valueOf(v).trim();
        return s.isEmpty() ? null : s;
    }

    public static String string(Object v) {
        return v == null ? null : String.valueOf(v);
    }

    public static BigDecimal decimal(Object v, String campo) {
        String s = texto(v);
        if (s == null) return null;
        try {
            return new BigDecimal(s);
        } catch (NumberFormatException e) {
            throw ApiException.invalido("Valor numérico inválido em " + campo + ".");
        }
    }

    public static Long longo(Object v, String campo) {
        BigDecimal d = decimal(v, campo);
        return d == null ? null : d.longValue();
    }

    public static Integer inteiro(Object v, String campo) {
        BigDecimal d = decimal(v, campo);
        return d == null ? null : d.intValue();
    }

    public static Boolean bool(Object v) {
        if (v == null) return null;
        if (v instanceof Boolean b) return b;
        if (v instanceof Number n) return n.intValue() != 0;
        String s = texto(v);
        if (s == null) return null;
        return switch (s.toLowerCase()) {
            case "true", "1", "sim", "yes" -> true;
            default -> false;
        };
    }

    public static LocalDate data(Object v, String campo) {
        String s = texto(v);
        if (s == null) return null;
        try {
            // aceita também DD/MM/AAAA (digitado à mão) e converte para a data do banco
            if (s.matches("\\d{1,2}/\\d{1,2}/\\d{4}")) {
                String[] p = s.split("/");
                return LocalDate.of(Integer.parseInt(p[2]), Integer.parseInt(p[1]), Integer.parseInt(p[0]));
            }
            return s.length() > 10 ? dataHora(s, campo).toLocalDate() : LocalDate.parse(s);
        } catch (RuntimeException e) {
            throw ApiException.invalido("Data inválida em " + campo + ".");
        }
    }

    public static LocalDateTime dataHora(Object v, String campo) {
        String s = texto(v);
        if (s == null) return null;
        try {
            if (s.length() <= 10) return LocalDate.parse(s).atStartOfDay();
            try {
                return LocalDateTime.parse(s);
            } catch (RuntimeException semOffset) {
                return OffsetDateTime.parse(s).withOffsetSameInstant(ZoneOffset.UTC).toLocalDateTime();
            }
        } catch (RuntimeException e) {
            throw ApiException.invalido("Data/hora inválida em " + campo + ".");
        }
    }
}
