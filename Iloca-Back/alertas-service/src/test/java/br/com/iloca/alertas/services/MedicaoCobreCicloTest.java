package br.com.iloca.alertas.services;

import br.com.iloca.alertas.clients.OperacaoClient.MedicaoLancada;
import br.com.iloca.alertas.common.pendencia.PendenciasDTO.MedicaoAGerar;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class MedicaoCobreCicloTest {

    // ciclo "21 a 20" fechado em 20/11
    private final MedicaoAGerar ciclo = new MedicaoAGerar("1", "CTR-1", "Cliente", "Obra", "21 a 20",
            LocalDate.of(2026, 10, 21), LocalDate.of(2026, 11, 20), 0);

    private boolean cobre(String periodo, String data) {
        return PendenciaService.cobre(new MedicaoLancada("1", periodo, data), ciclo);
    }

    @Test
    void periodoInformadoPrecisaCruzarOCiclo() {
        assertTrue(cobre("2026-10-21 a 2026-11-20", "2026-12-19 00:00:00"));
        assertFalse(cobre("2026-09-21 a 2026-10-20", "2026-12-19 00:00:00"));
    }

    @Test
    void semPeriodoLancadaDepoisDoFechamentoBaixaOAlerta() {
        assertTrue(cobre("2026-11", "2026-11-25 00:00:00"));
        assertTrue(cobre("2026-12", "2026-12-02 00:00:00"));
    }

    @Test
    void mesDeOutroCicloNaoBaixa() {
        assertFalse(cobre("2026-10", "2026-10-22 00:00:00"));
        assertFalse(cobre("2026-10", "2026-12-02 00:00:00"));
    }
}
