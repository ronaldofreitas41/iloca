package br.com.iloca.operacao.common.revisao;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** Corpo de criação/edição. Campos ausentes não alteram o registro; empresa_id nunca é aceito do cliente. */
@Serdeable
public record RevisaoRequestDTO(
        @JsonProperty("equipamento_id") Object equipamentoId,
        @JsonProperty("tipo") String tipo,
        @JsonProperty("km_atual") Object kmAtual,
        @JsonProperty("km_proxima") Object kmProxima,
        @JsonProperty("horas_atual") Object horasAtual,
        @JsonProperty("horas_proxima") Object horasProxima,
        @JsonProperty("data_realizacao") Object dataRealizacao,
        @JsonProperty("data_proxima") Object dataProxima,
        @JsonProperty("status") String status,
        @JsonProperty("observacoes") String observacoes,
        @JsonProperty("criado_em") Object criadoEm) {}
