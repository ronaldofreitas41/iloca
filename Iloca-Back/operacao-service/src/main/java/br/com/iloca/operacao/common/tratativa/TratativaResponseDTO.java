package br.com.iloca.operacao.common.tratativa;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Serdeable
public record TratativaResponseDTO(
        @JsonProperty("id") Long id,
        @JsonProperty("usuario_id") String usuarioId,
        @JsonProperty("titulo") String titulo,
        @JsonProperty("descricao") String descricao,
        @JsonProperty("responsavel") String responsavel,
        @JsonProperty("prazo") LocalDate prazo,
        @JsonProperty("status") String status,
        @JsonProperty("criado_em") LocalDateTime criadoEm,
        @JsonProperty("atualizado_em") LocalDateTime atualizadoEm) {}
