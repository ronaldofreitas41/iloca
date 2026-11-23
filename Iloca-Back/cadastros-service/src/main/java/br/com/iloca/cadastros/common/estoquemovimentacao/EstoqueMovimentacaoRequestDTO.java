package br.com.iloca.cadastros.common.estoquemovimentacao;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** Corpo de criação/edição. Campos ausentes não alteram o registro; empresa_id nunca é aceito do cliente. */
@Serdeable
public record EstoqueMovimentacaoRequestDTO(
        @JsonProperty("estoque_id") Object estoqueId,
        @JsonProperty("codigo") String codigo,
        @JsonProperty("descricao") String descricao,
        @JsonProperty("tipo") String tipo,
        @JsonProperty("quantidade") Object quantidade,
        @JsonProperty("saldo_anterior") Object saldoAnterior,
        @JsonProperty("saldo_novo") Object saldoNovo,
        @JsonProperty("motivo") String motivo,
        @JsonProperty("observacoes") String observacoes,
        @JsonProperty("origem") String origem,
        @JsonProperty("usuario") String usuario,
        @JsonProperty("criado_em") Object criadoEm,
        @JsonProperty("custo_unitario") Object custoUnitario,
        @JsonProperty("fornecedor") String fornecedor) {}
