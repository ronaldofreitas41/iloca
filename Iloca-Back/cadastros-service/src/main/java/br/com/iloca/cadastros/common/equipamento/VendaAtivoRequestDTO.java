package br.com.iloca.cadastros.common.equipamento;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

import java.util.List;

/** Venda de um veículo da frota. As parcelas (entrada inclusive) precisam somar o valor da venda. */
@Serdeable
public record VendaAtivoRequestDTO(
        @JsonProperty("cliente") String cliente,
        @JsonProperty("data_venda") String dataVenda,
        @JsonProperty("valor") Object valor,
        @JsonProperty("parcelas") Object parcelas,
        /** implementos cadastrados que vão junto; os demais do veículo ficam sem vínculo */
        @JsonProperty("implementos") List<Long> implementos,
        /** implemento informado no próprio cadastro do veículo */
        @JsonProperty("implemento_do_cadastro") Boolean implementoDoCadastro,
        @JsonProperty("observacoes") String observacoes) {}
