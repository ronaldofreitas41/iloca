package br.com.iloca.financeiro.kafka.event;

import io.micronaut.serde.annotation.Serdeable;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Contrato do evento publicado pelo operacao-service. O financeiro só gera os lançamentos descritos aqui
 * (uma conta a receber para medição de contratante, despesas para parceiro/corretor).
 */
@Serdeable
public record MedicaoAprovadaEventDTO(
        Long empresaId,
        Long medicaoId,
        String numero,
        ContaReceberItem receber,
        List<DespesaItem> despesas) {

    @Serdeable
    public record ContaReceberItem(String cliente, String competencia, BigDecimal valor, String observacoes,
                                   LocalDate emissao, LocalDate vencimento) {}

    @Serdeable
    public record DespesaItem(String descricao, String categoria, String fornecedor, BigDecimal valor,
                              LocalDate competencia, LocalDate vencimento, String placa, String origem) {}
}
