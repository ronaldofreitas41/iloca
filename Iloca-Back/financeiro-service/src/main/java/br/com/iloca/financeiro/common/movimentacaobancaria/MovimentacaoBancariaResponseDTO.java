package br.com.iloca.financeiro.common.movimentacaobancaria;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Serdeable
public record MovimentacaoBancariaResponseDTO(
        @JsonProperty("id") Long id,
        @JsonProperty("saldo_anterior") BigDecimal saldoAnterior,
        @JsonProperty("saldo_novo") BigDecimal saldoNovo,
        @JsonProperty("ref_tipo") String refTipo,
        @JsonProperty("ref_id") String refId,
        @JsonProperty("data") LocalDateTime data,
        @JsonProperty("funcionario") String funcionario,
        @JsonProperty("usuario") String usuario,
        @JsonProperty("tipo") String tipo,
        @JsonProperty("valor") BigDecimal valor,
        @JsonProperty("motivo") String motivo,
        @JsonProperty("conta_id") Long contaId) {}
