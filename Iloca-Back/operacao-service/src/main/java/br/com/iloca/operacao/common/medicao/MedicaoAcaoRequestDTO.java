package br.com.iloca.operacao.common.medicao;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** { "acao": "aprovar" | "retornar", "motivo": "...", "desconto_valor": 10.5 } */
@Serdeable
public record MedicaoAcaoRequestDTO(
        @JsonProperty("acao") String acao,
        @JsonProperty("motivo") String motivo,
        @JsonProperty("desconto_valor") Object descontoValor) {}
