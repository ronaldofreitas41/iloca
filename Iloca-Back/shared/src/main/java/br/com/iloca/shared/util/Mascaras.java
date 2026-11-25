package br.com.iloca.shared.util;

/**
 * Máscaras de CPF, CNPJ e telefone. O banco guarda os valores já formatados (ex.: 123.456.789-09).
 * Valores com quantidade de dígitos diferente da esperada (ex.: telefone internacional) são mantidos como vieram.
 */
public final class Mascaras {
    private Mascaras() {}

    private static String digitos(String v) {
        return v.replaceAll("[^0-9]", "");
    }

    public static String cpf(String v) {
        if (v == null || v.isBlank()) return v;
        String d = digitos(v);
        return d.length() == 11 ? "%s.%s.%s-%s".formatted(d.substring(0, 3), d.substring(3, 6), d.substring(6, 9), d.substring(9)) : v.trim();
    }

    public static String cnpj(String v) {
        if (v == null || v.isBlank()) return v;
        String d = digitos(v);
        return d.length() == 14
                ? "%s.%s.%s/%s-%s".formatted(d.substring(0, 2), d.substring(2, 5), d.substring(5, 8), d.substring(8, 12), d.substring(12))
                : v.trim();
    }

    /** 11 dígitos = CPF, 14 = CNPJ; outro tamanho fica como veio. */
    public static String cpfCnpj(String v) {
        if (v == null || v.isBlank()) return v;
        int n = digitos(v).length();
        return n == 11 ? cpf(v) : n == 14 ? cnpj(v) : v.trim();
    }

    /** 10 dígitos: (11) 1234-5678; 11 dígitos: (11) 91234-5678. */
    public static String telefone(String v) {
        if (v == null || v.isBlank()) return v;
        String d = digitos(v);
        if (d.length() == 10) return "(%s) %s-%s".formatted(d.substring(0, 2), d.substring(2, 6), d.substring(6));
        if (d.length() == 11) return "(%s) %s-%s".formatted(d.substring(0, 2), d.substring(2, 7), d.substring(7));
        return v.trim();
    }
}
