package br.com.iloca.operacao.kafka.event;

import io.micronaut.serde.annotation.Serdeable;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** Contrato com o financeiro-service: o que deve ser lançado quando a medição é aprovada. */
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
