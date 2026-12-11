package br.com.iloca.cadastros.services;

import br.com.iloca.cadastros.kafka.FinanciamentoGeradoEventDTO;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.util.Conv;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** Parcelas de financiamento de veículo ou implemento (mesma regra do sistema anterior). */
final class Parcelas {

    /** Veículos: só financiamento bancário ou consórcio. */
    static final List<String> MODALIDADES_VEICULO = List.of("CDC", "Finame", "Consórcio");
    /** Implementos também podem ser financiados direto pela fábrica ou pelo vendedor. */
    static final List<String> MODALIDADES_IMPLEMENTO = List.of("CDC", "Finame", "Consórcio", "Fábrica", "Vendedor");

    private Parcelas() {}

    /** Valida e converte as parcelas enviadas pela tela; vazio quando não há o que lançar. */
    static List<FinanciamentoGeradoEventDTO.Parcela> ler(String situacao, String modalidade, String tipo, Object bruto, boolean obrigatorias,
                                                          List<String> modalidades) {
        if (situacao == null || !situacao.toLowerCase().startsWith("financ")) return List.of();
        List<?> lista = bruto instanceof List<?> l ? l : List.of();
        if (lista.isEmpty() && !obrigatorias) return List.of();
        if (modalidade == null || !modalidades.contains(modalidade)) {
            throw ApiException.invalido("Selecione a modalidade do financiamento: " + String.join(", ", modalidades) + ".");
        }
        if (tipo == null || !Set.of("fixa", "variavel").contains(tipo)) {
            throw ApiException.invalido("Informe se as parcelas são fixas ou variáveis.");
        }
        if (lista.isEmpty()) throw ApiException.invalido("Cadastre as parcelas do financiamento (valor e vencimento).");
        if (lista.size() > 120) throw ApiException.invalido("O financiamento aceita no máximo 120 parcelas.");
        List<FinanciamentoGeradoEventDTO.Parcela> saida = new ArrayList<>();
        for (Object item : lista) {
            int numero = saida.size() + 1;
            if (!(item instanceof Map<?, ?> m)) throw ApiException.invalido("Parcela " + numero + " inválida.");
            BigDecimal valor = Conv.decimal(m.get("valor"), "valor da parcela " + numero);
            LocalDate vencimento = Conv.data(m.get("data_vencimento"), "vencimento da parcela " + numero);
            if (valor == null || valor.signum() <= 0) throw ApiException.invalido("Informe o valor da parcela " + numero + ".");
            if (vencimento == null) throw ApiException.invalido("Informe o vencimento da parcela " + numero + ".");
            saida.add(new FinanciamentoGeradoEventDTO.Parcela(valor, vencimento));
        }
        return saida;
    }
}
