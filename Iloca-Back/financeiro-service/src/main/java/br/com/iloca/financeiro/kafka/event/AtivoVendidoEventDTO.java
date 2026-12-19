package br.com.iloca.financeiro.kafka.event;

import io.micronaut.serde.annotation.Serdeable;

import java.time.LocalDate;
import java.util.List;

/** Venda de veículo da frota: o financeiro lança uma conta a receber por parcela. */
@Serdeable
public record AtivoVendidoEventDTO(Long empresaId, String vendaId, String cliente, LocalDate dataVenda, String descricao,
                                   List<FinanciamentoGeradoEventDTO.Parcela> parcelas) {}
