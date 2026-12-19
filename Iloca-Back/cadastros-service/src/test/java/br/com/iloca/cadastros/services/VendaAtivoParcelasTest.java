package br.com.iloca.cadastros.services;

import br.com.iloca.shared.error.ApiException;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class VendaAtivoParcelasTest {

    private static Map<String, Object> parcela(String valor) {
        return Map.of("valor", valor, "data_vencimento", "2026-12-19");
    }

    @Test
    void aceitaParcelasQueSomamOValor() {
        assertEquals(2, VendaAtivoService.parcelas(new BigDecimal("100.00"), List.of(parcela("33.33"), parcela("66.67"))).size());
    }

    @Test
    void recusaSomaDiferenteDoValor() {
        assertThrows(ApiException.class, () -> VendaAtivoService.parcelas(new BigDecimal("100"), List.of(parcela("99.99"))));
    }
}
