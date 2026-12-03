package br.com.iloca.alertas.common.pendenciamanual;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** Corpo de criação/edição. Campos ausentes não alteram o registro; empresa_id nunca é aceito do cliente. */
@Serdeable
public record PendenciaManualRequestDTO(
        @JsonProperty("titulo") String titulo,
        @JsonProperty("descricao") String descricao,
        @JsonProperty("vencimento") Object vencimento,
        @JsonProperty("responsavel") String responsavel,
        @JsonProperty("status") String status,
        @JsonProperty("criado_por") String criadoPor,
        @JsonProperty("criado_em") Object criadoEm,
        @JsonProperty("concluido_por") String concluidoPor,
        @JsonProperty("concluido_em") Object concluidoEm,
        @JsonProperty("remarcacoes") Object remarcacoes,
        @JsonProperty("remarcada_em") Object remarcadaEm,
        @JsonProperty("foto") String foto) {}
