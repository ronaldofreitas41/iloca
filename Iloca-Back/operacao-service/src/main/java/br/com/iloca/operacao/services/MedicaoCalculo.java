package br.com.iloca.operacao.services;

import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.util.Conv;

import java.math.BigDecimal;
import java.math.MathContext;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Cálculo da medição lançada pela tela (mesma regra do sistema anterior): valor de cada placa por hora ou mensal,
 * excedente, desconto e vendas/avarias, e uma medição própria para cada parceiro.
 */
final class MedicaoCalculo {

    static final String HORA = "Valor por Hora";
    static final String MENSAL = "Valor Mensal";
    static final String MISTO = "Misto";

    private static final Pattern PERIODO = Pattern.compile("^(\\d{4}-\\d{2}-\\d{2})\\s*(?:a|até)\\s*(\\d{4}-\\d{2}-\\d{2})$");

    private MedicaoCalculo() {}

    /** Placas já calculadas e a soma delas. */
    record Placas(List<Map<String, Object>> itens, BigDecimal total) {}

    @SuppressWarnings("unchecked")
    static List<Map<String, Object>> objetos(Object lista, String erro) {
        if (lista == null) return new ArrayList<>();
        if (!(lista instanceof List<?> l)) throw ApiException.invalido(erro);
        List<Map<String, Object>> saida = new ArrayList<>();
        for (Object o : l) {
            if (!(o instanceof Map<?, ?> m)) throw ApiException.invalido(erro);
            saida.add(new LinkedHashMap<>((Map<String, Object>) m));
        }
        return saida;
    }

    static String texto(Object v) {
        return v == null ? "" : String.valueOf(v).trim();
    }

    static String limitar(String v, int tamanho) {
        return v == null || v.length() <= tamanho ? v : v.substring(0, tamanho);
    }

    static String normalizarPlaca(Object placa) {
        return texto(placa).toUpperCase().replaceAll("\\s+", "");
    }

    static BigDecimal numero(Object v, String campo) {
        BigDecimal n = Conv.decimal(v, campo);
        return n == null ? BigDecimal.ZERO : n;
    }

    static BigDecimal dinheiro(BigDecimal v) {
        return v.setScale(2, RoundingMode.HALF_UP);
    }

    /** Dias do período "AAAA-MM-DD a AAAA-MM-DD" (ou do mês "AAAA-MM"). */
    static Integer diasDoPeriodo(String periodo) {
        try {
            Matcher m = PERIODO.matcher(periodo);
            if (m.matches()) {
                LocalDate inicio = LocalDate.parse(m.group(1));
                LocalDate fim = LocalDate.parse(m.group(2));
                return fim.isBefore(inicio) ? null : (int) ChronoUnit.DAYS.between(inicio, fim) + 1;
            }
            return periodo.matches("\\d{4}-\\d{2}") ? YearMonth.parse(periodo).lengthOfMonth() : null;
        } catch (RuntimeException e) {
            return null;
        }
    }

    static Placas calcular(List<Map<String, Object>> entrada, String tipoMedicao, Integer diasMes) {
        List<Map<String, Object>> itens = new ArrayList<>();
        BigDecimal total = BigDecimal.ZERO;
        for (Map<String, Object> item : entrada) {
            String placa = normalizarPlaca(item.get("placa"));
            String tipo = MISTO.equals(tipoMedicao) ? texto(item.get("tipo_cobranca")) : tipoMedicao;
            if (placa.isEmpty()) throw ApiException.invalido("Uma ou mais placas estão inválidas.");
            if (!HORA.equals(tipo) && !MENSAL.equals(tipo)) {
                throw ApiException.invalido("Informe se a placa " + placa + " é por hora ou mensal.");
            }
            boolean mensal = MENSAL.equals(tipo);
            BigDecimal valor = dinheiro(numero(item.get("valor"), "valor da placa " + placa));
            BigDecimal quantidade = numero(item.get(mensal ? "dias_trabalhados" : "horas_trabalhadas"), "quantidade da placa " + placa);
            if (valor.signum() < 0 || quantidade.signum() < 0) {
                throw ApiException.invalido("Informe uma placa e um valor válido para cada veículo.");
            }
            BigDecimal calculado = mensal
                    ? dinheiro(valor.multiply(quantidade).divide(BigDecimal.valueOf(diasMes), MathContext.DECIMAL64))
                    : dinheiro(valor.multiply(quantidade));

            Map<String, Object> saida = new LinkedHashMap<>();
            saida.put("placa", placa);
            saida.put("valor", valor);
            saida.put("tipo_cobranca", tipo);
            if (!texto(item.get("equipamento")).isEmpty()) saida.put("equipamento", texto(item.get("equipamento")));
            BigDecimal contratadas = numero(item.get("horas_contratadas"), "horas contratadas");
            if (contratadas.signum() > 0) saida.put("horas_contratadas", contratadas);
            saida.put(mensal ? "dias_trabalhados" : "horas_trabalhadas", quantidade);
            if (!texto(item.get("parceiro")).isEmpty()) saida.put("parceiro", limitar(texto(item.get("parceiro")), 150));
            saida.put("valor_calculado", calculado);
            itens.add(saida);
            total = total.add(calculado);
        }
        return new Placas(itens, dinheiro(total));
    }

    /** (placas + excedente) - desconto% +/- vendas. O desconto não incide sobre as vendas. */
    static BigDecimal total(BigDecimal placas, BigDecimal excedente, BigDecimal descontoPercentual, List<Map<String, Object>> vendas) {
        BigDecimal bruto = placas.add(excedente);
        BigDecimal desconto = dinheiro(bruto.multiply(descontoPercentual).divide(BigDecimal.valueOf(100), MathContext.DECIMAL64));
        BigDecimal ajuste = BigDecimal.ZERO;
        for (Map<String, Object> venda : vendas) {
            BigDecimal valor = numero(venda.get("total"), "total da venda");
            ajuste = ajuste.add("-".equals(venda.get("sinal_medicao")) ? valor.negate() : valor);
        }
        return dinheiro(bruto.subtract(desconto).add(ajuste));
    }
}
