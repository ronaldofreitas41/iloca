package br.com.iloca.financeiro.kafka.event;

import io.micronaut.serde.annotation.Serdeable;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** Financiamento de veículo/implemento da frota: o financeiro lança uma despesa por parcela. */
@Serdeable
public record FinanciamentoGeradoEventDTO(Long empresaId, String origem, String descricao, String fornecedor, String placa,
                                          List<Parcela> parcelas) {

    @Serdeable
    public record Parcela(BigDecimal valor, LocalDate vencimento) {}
}
