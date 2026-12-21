package br.com.iloca.financeiro.common.despesa;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

import java.math.BigDecimal;

/** Resumo da quitação em lote: quantas contas, total previsto, total pago e a diferença (desconto ou acréscimo). */
@Serdeable
public record QuitacaoLoteResponseDTO(
        @JsonProperty("quantidade") int quantidade,
        @JsonProperty("valor_total") BigDecimal valorTotal,
        @JsonProperty("valor_pago") BigDecimal valorPago,
        @JsonProperty("diferenca") BigDecimal diferenca) {}
