package br.com.iloca.financeiro.common.despesa;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/** Contas a pagar e a receber vencidas ou que vencem em até 10 dias. diasAtraso: positivo = atrasada; zero = vence hoje; negativo = faltam dias. */
@Serdeable
public record ContasVencidasDTO(
        @JsonProperty("pagar") List<Pagar> pagar,
        @JsonProperty("receber") List<Receber> receber,
        @JsonProperty("acesso") Map<String, Boolean> acesso) {

    @Serdeable
    public record Pagar(
            @JsonProperty("id") Long id,
            @JsonProperty("numero") String numero,
            @JsonProperty("descricao") String descricao,
            @JsonProperty("categoria") String categoria,
            @JsonProperty("fornecedor") String fornecedor,
            @JsonProperty("placa") String placa,
            @JsonProperty("vencimento") LocalDate vencimento,
            @JsonProperty("valor") BigDecimal valor,
            @JsonProperty("diasAtraso") long diasAtraso) {}

    @Serdeable
    public record Receber(
            @JsonProperty("id") String id,
            @JsonProperty("numero") String numero,
            @JsonProperty("cliente") String cliente,
            @JsonProperty("descricao") String descricao,
            @JsonProperty("status") String status,
            @JsonProperty("vencimento") LocalDate vencimento,
            @JsonProperty("valor") BigDecimal valor,
            @JsonProperty("diasAtraso") long diasAtraso) {}
}
