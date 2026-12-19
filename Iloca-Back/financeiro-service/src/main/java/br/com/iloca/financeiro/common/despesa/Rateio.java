package br.com.iloca.financeiro.common.despesa;

import br.com.iloca.shared.error.ApiException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/** Divisão de uma despesa (um boleto, um vencimento) entre várias placas. */
public final class Rateio {

    private Rateio() {
    }

    /** Placas preenchidas e sem repetir, valores positivos e soma igual ao total. Devolve a lista normalizada. */
    public static List<RateioItem> validar(List<RateioItem> itens, BigDecimal total) {
        List<RateioItem> saida = new ArrayList<>();
        Set<String> vistas = new HashSet<>();
        BigDecimal soma = BigDecimal.ZERO;
        for (RateioItem item : itens) {
            String placa = item == null || item.placa() == null ? "" : item.placa().trim().toUpperCase(Locale.ROOT);
            if (placa.isEmpty()) throw ApiException.invalido("Informe a placa em todas as linhas do rateio.");
            if (!vistas.add(placa.replaceAll("[^A-Z0-9]", ""))) throw ApiException.invalido("A placa " + placa + " está repetida no rateio.");
            BigDecimal valor = item.valor() == null ? BigDecimal.ZERO : item.valor().setScale(2, RoundingMode.HALF_UP);
            if (valor.signum() <= 0) throw ApiException.invalido("Informe o valor da placa " + placa + ".");
            soma = soma.add(valor);
            saida.add(new RateioItem(placa, valor));
        }
        if (total == null || soma.compareTo(total) != 0) {
            throw ApiException.invalido("A soma das placas (R$ " + soma + ") precisa ser igual ao valor da despesa (R$ " + total + ").");
        }
        return saida;
    }

    /** Mesma proporção aplicada a outro total (parcela ou restante). A última placa fica com os centavos que sobrarem. */
    public static List<RateioItem> proporcional(List<RateioItem> itens, BigDecimal novoTotal) {
        BigDecimal atual = itens.stream().map(RateioItem::valor).reduce(BigDecimal.ZERO, BigDecimal::add);
        List<RateioItem> saida = new ArrayList<>();
        BigDecimal usado = BigDecimal.ZERO;
        for (int i = 0; i < itens.size(); i++) {
            BigDecimal valor = i == itens.size() - 1
                    ? novoTotal.subtract(usado)
                    : itens.get(i).valor().multiply(novoTotal).divide(atual, 2, RoundingMode.DOWN);
            usado = usado.add(valor);
            saida.add(new RateioItem(itens.get(i).placa(), valor));
        }
        return saida;
    }
}
