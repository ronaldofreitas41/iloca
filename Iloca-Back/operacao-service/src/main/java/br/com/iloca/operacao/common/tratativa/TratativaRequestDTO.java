package br.com.iloca.operacao.common.tratativa;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** Corpo de criação/edição. Campos ausentes não alteram o registro; empresa_id nunca é aceito do cliente. */
@Serdeable
public record TratativaRequestDTO(
        @JsonProperty("usuario_id") String usuarioId,
        @JsonProperty("titulo") String titulo,
        @JsonProperty("descricao") String descricao,
        @JsonProperty("responsavel") String responsavel,
        @JsonProperty("prazo") Object prazo,
        @JsonProperty("status") String status,
        @JsonProperty("criado_em") Object criadoEm,
        @JsonProperty("atualizado_em") Object atualizadoEm) {}
