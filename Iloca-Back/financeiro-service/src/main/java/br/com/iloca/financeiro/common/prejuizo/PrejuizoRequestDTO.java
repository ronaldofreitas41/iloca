package br.com.iloca.financeiro.common.prejuizo;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** Corpo de criação/edição. Campos ausentes não alteram o registro; empresa_id nunca é aceito do cliente. */
@Serdeable
public record PrejuizoRequestDTO(
        @JsonProperty("conta_receber_id") String contaReceberId,
        @JsonProperty("cliente") String cliente,
        @JsonProperty("vencimento_original") Object vencimentoOriginal,
        @JsonProperty("negociado_em") Object negociadoEm,
        @JsonProperty("numero") String numero,
        @JsonProperty("equipamento_id") Object equipamentoId,
        @JsonProperty("funcionario_id") Object funcionarioId,
        @JsonProperty("data") Object data,
        @JsonProperty("descricao") String descricao,
        @JsonProperty("valor") Object valor,
        @JsonProperty("status") String status,
        @JsonProperty("observacoes") String observacoes,
        @JsonProperty("criado_em") Object criadoEm) {}
