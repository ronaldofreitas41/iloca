package br.com.iloca.financeiro;

import br.com.iloca.financeiro.common.despesa.Rateio;
import br.com.iloca.financeiro.common.despesa.RateioItem;
import br.com.iloca.shared.error.ApiException;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class RateioTest {

    private static RateioItem item(String placa, String valor) {
        return new RateioItem(placa, new BigDecimal(valor));
    }

    @Test
    void somaPrecisaFecharComOTotal() {
        List<RateioItem> itens = List.of(item("abc1d23", "6000"), item("DEF4G56", "4000"));
        assertEquals("ABC1D23", Rateio.validar(itens, new BigDecimal("10000.00")).get(0).placa());
        assertThrows(ApiException.class, () -> Rateio.validar(itens, new BigDecimal("10000.01")));
    }

    @Test
    void placaRepetidaEValorZeradoSaoRecusados() {
        assertThrows(ApiException.class, () -> Rateio.validar(List.of(item("ABC-1D23", "5"), item("abc1d23", "5")), new BigDecimal("10")));
        assertThrows(ApiException.class, () -> Rateio.validar(List.of(item("ABC1D23", "10"), item("DEF4G56", "0")), new BigDecimal("10")));
    }

    @Test
    void proporcionalMantemOTotalExato() {
        List<RateioItem> itens = List.of(item("A", "1"), item("B", "1"), item("C", "1"));
        List<RateioItem> partes = Rateio.proporcional(itens, new BigDecimal("100.00"));
        assertEquals(new BigDecimal("33.33"), partes.get(0).valor());
        assertEquals(new BigDecimal("33.34"), partes.get(2).valor());
    }
}
