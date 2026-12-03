package br.com.iloca.alertas.common.pendenciamanual;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Serdeable
public record PendenciaManualResponseDTO(
        @JsonProperty("id") Long id,
        @JsonProperty("titulo") String titulo,
        @JsonProperty("descricao") String descricao,
        @JsonProperty("vencimento") LocalDate vencimento,
        @JsonProperty("responsavel") String responsavel,
        @JsonProperty("status") String status,
        @JsonProperty("criado_por") String criadoPor,
        @JsonProperty("criado_em") LocalDateTime criadoEm,
        @JsonProperty("concluido_por") String concluidoPor,
        @JsonProperty("concluido_em") LocalDateTime concluidoEm,
        @JsonProperty("remarcacoes") Integer remarcacoes,
        @JsonProperty("remarcada_em") LocalDateTime remarcadaEm,
        @JsonProperty("foto") String foto) {}
