package br.com.iloca.financeiro.common.investimento;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** Corpo de criação/edição. Campos ausentes não alteram o registro; empresa_id nunca é aceito do cliente. */
@Serdeable
public record InvestimentoRequestDTO(
        @JsonProperty("empresa_emitente_id") Object empresaEmitenteId,
        @JsonProperty("descricao") String descricao,
        @JsonProperty("tipo") String tipo,
        @JsonProperty("data_inicio") Object dataInicio,
        @JsonProperty("data_fim") Object dataFim,
        @JsonProperty("valor_total") Object valorTotal,
        @JsonProperty("valor_pago") Object valorPago,
        @JsonProperty("valor_pendente") Object valorPendente,
        @JsonProperty("status") String status,
        @JsonProperty("observacoes") String observacoes,
        @JsonProperty("criado_em") Object criadoEm) {}
