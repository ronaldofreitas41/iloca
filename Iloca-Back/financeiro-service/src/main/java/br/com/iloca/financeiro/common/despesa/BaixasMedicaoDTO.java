package br.com.iloca.financeiro.common.despesa;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** Se já existe recebimento/pagamento baixado para os lançamentos de uma medição. */
@Serdeable
public record BaixasMedicaoDTO(
        @JsonProperty("recebimento_baixado") boolean recebimentoBaixado,
        @JsonProperty("pagamento_baixado") boolean pagamentoBaixado) {}
