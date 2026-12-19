package br.com.iloca.financeiro.services;

import br.com.iloca.financeiro.common.despesa.RateioItem;
import br.com.iloca.shared.util.Json;
import jakarta.inject.Singleton;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/** Coluna "rateio" (texto JSON) para lista e de volta. */
@Singleton
public class RateioJson {

    private final Json json;

    public RateioJson(Json json) {
        this.json = json;
    }

    public String texto(List<RateioItem> itens) {
        return itens == null || itens.isEmpty() ? null : json.paraTexto(itens);
    }

    public List<RateioItem> ler(String texto) {
        if (!(json.paraObjeto(texto) instanceof List<?> lista)) return null;
        return lista.stream().map(o -> {
            Map<?, ?> m = (Map<?, ?>) o;
            return new RateioItem(String.valueOf(m.get("placa")), new BigDecimal(String.valueOf(m.get("valor"))).setScale(2, java.math.RoundingMode.HALF_UP));
        }).toList();
    }
}
