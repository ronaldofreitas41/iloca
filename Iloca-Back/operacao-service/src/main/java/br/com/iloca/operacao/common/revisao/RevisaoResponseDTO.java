package br.com.iloca.operacao.common.revisao;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Serdeable
public record RevisaoResponseDTO(
        @JsonProperty("id") Long id,
        @JsonProperty("equipamento_id") Long equipamentoId,
        @JsonProperty("tipo") String tipo,
        @JsonProperty("km_atual") BigDecimal kmAtual,
        @JsonProperty("km_proxima") BigDecimal kmProxima,
        @JsonProperty("horas_atual") BigDecimal horasAtual,
        @JsonProperty("horas_proxima") BigDecimal horasProxima,
        @JsonProperty("data_realizacao") LocalDate dataRealizacao,
        @JsonProperty("data_proxima") LocalDate dataProxima,
        @JsonProperty("status") String status,
        @JsonProperty("observacoes") String observacoes,
        @JsonProperty("criado_em") LocalDateTime criadoEm) {}
