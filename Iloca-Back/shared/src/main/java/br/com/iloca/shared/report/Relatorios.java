package br.com.iloca.shared.report;

import br.com.iloca.shared.error.ApiException;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public final class Relatorios {

    /** Período do relatório: [inicio, fimExclusivo). */
    public record Periodo(LocalDate inicio, LocalDate fimExclusivo) {}

    public static final String GERAL = "Geral";

    private Relatorios() {}

    public static Coluna col(String chave, String rotulo) {
        return new Coluna(chave, rotulo, "texto");
    }

    public static Coluna col(String chave, String rotulo, String tipo) {
        return new Coluna(chave, rotulo, tipo);
    }

    public static Periodo periodo(String inicio, String fim) {
        try {
            if (inicio == null || inicio.isBlank() || fim == null || fim.isBlank()) {
                throw ApiException.invalido("Informe o período (início e fim).");
            }
            LocalDate i = LocalDate.parse(inicio.trim());
            LocalDate f = LocalDate.parse(fim.trim());
            if (f.isBefore(i)) throw ApiException.invalido("A data final não pode ser anterior à inicial.");
            return new Periodo(i, f.plusDays(1));
        } catch (DateTimeParseException e) {
            throw ApiException.invalido("Período inválido (use AAAA-MM-DD).");
        }
    }

    /** Monta o relatório somando, no rodapé, as colunas indicadas em {@code somar}. */
    public static Relatorio montar(String titulo, List<Coluna> colunas, List<Map<String, Object>> linhas, List<String> somar) {
        Map<String, Double> totais = new LinkedHashMap<>();
        for (String chave : somar) {
            double soma = 0;
            for (Map<String, Object> l : linhas) {
                if (l.get(chave) instanceof Number n) soma += n.doubleValue();
            }
            totais.put(chave, arredondar(soma));
        }
        return new Relatorio(titulo, colunas, linhas, totais, somar);
    }

    public static double arredondar(double v) {
        return Math.round((v + 1e-9) * 100.0) / 100.0;
    }

    /** Texto ou "-" quando vazio. */
    public static String txt(Object v) {
        return v == null || String.valueOf(v).isBlank() ? "-" : String.valueOf(v);
    }

    /** Valor numérico de textos em qualquer formato usual: "1234.50", "1.234,50", "R$ 1.234,50". */
    public static double numero(Object v) {
        if (v == null) return 0;
        if (v instanceof Number n) return n.doubleValue();
        String t = String.valueOf(v).trim().replaceAll("[^\\d,.\\-]", "");
        if (t.isEmpty()) return 0;
        int virgula = t.lastIndexOf(',');
        int ponto = t.lastIndexOf('.');
        if (virgula >= 0 && ponto >= 0) t = virgula > ponto ? t.replace(".", "").replace(',', '.') : t.replace(",", "");
        else if (virgula >= 0) t = t.replace(".", "").replace(',', '.');
        else if (ponto >= 0 && t.matches("-?\\d{1,3}(\\.\\d{3})+")) t = t.replace(".", "");
        try {
            return Double.parseDouble(t);
        } catch (NumberFormatException e) {
            return 0;
        }
    }
}
