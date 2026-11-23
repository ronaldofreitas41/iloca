package br.com.iloca.cadastros.common.estoquemovimentacao;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Serdeable
public record EstoqueMovimentacaoResponseDTO(
        @JsonProperty("id") Long id,
        @JsonProperty("estoque_id") Long estoqueId,
        @JsonProperty("codigo") String codigo,
        @JsonProperty("descricao") String descricao,
        @JsonProperty("tipo") String tipo,
        @JsonProperty("quantidade") BigDecimal quantidade,
        @JsonProperty("saldo_anterior") BigDecimal saldoAnterior,
        @JsonProperty("saldo_novo") BigDecimal saldoNovo,
        @JsonProperty("motivo") String motivo,
        @JsonProperty("observacoes") String observacoes,
        @JsonProperty("origem") String origem,
        @JsonProperty("usuario") String usuario,
        @JsonProperty("criado_em") LocalDateTime criadoEm,
        @JsonProperty("custo_unitario") BigDecimal custoUnitario,
        @JsonProperty("fornecedor") String fornecedor) {}
