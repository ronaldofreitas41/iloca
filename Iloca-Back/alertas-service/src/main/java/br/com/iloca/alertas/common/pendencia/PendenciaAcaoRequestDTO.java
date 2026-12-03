package br.com.iloca.alertas.common.pendencia;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** { "acao": "criar_manual" | "editar_manual" | "concluir_manual" | "excluir_manual" | "remarcar_manual", ... } */
@Serdeable
public record PendenciaAcaoRequestDTO(
        @JsonProperty("acao") String acao,
        @JsonProperty("id") Object id,
        @JsonProperty("titulo") String titulo,
        @JsonProperty("descricao") String descricao,
        @JsonProperty("vencimento") Object vencimento,
        @JsonProperty("responsavel") String responsavel,
        @JsonProperty("ajudaId") Object ajudaId,
        @JsonProperty("mes") String mes,
        @JsonProperty("foto") String foto,
        @JsonProperty("prioridade") String prioridade) {}
