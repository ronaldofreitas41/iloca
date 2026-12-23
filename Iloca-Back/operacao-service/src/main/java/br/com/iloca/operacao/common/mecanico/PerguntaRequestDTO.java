package br.com.iloca.operacao.common.mecanico;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

import java.util.List;

/** Conversa inteira a cada pergunta (o servidor não guarda nada); a última mensagem é a pergunta do usuário. */
@Serdeable
public record PerguntaRequestDTO(
        @JsonProperty("mensagens") List<Mensagem> mensagens,
        @JsonProperty("equipamento_id") Long equipamentoId) {

    /** papel: "usuario" ou "assistente". */
    @Serdeable
    public record Mensagem(@JsonProperty("papel") String papel, @JsonProperty("texto") String texto) {}
}
