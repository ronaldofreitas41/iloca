package br.com.iloca.financeiro.common.despesa;

import br.com.iloca.financeiro.common.acao.AcaoFinanceiraRequestDTO.ParcelaDTO;
import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

import java.util.List;

/** Lançamento de uma despesa, à vista (valor + data_vencimento) ou parcelada (parcelas). */
@Serdeable
public record DespesaParceladaRequestDTO(
        @JsonProperty("descricao") String descricao,
        @JsonProperty("categoria") String categoria,
        @JsonProperty("fornecedor") String fornecedor,
        @JsonProperty("data_competencia") Object dataCompetencia,
        @JsonProperty("data_vencimento") Object dataVencimento,
        @JsonProperty("valor") Object valor,
        @JsonProperty("observacoes") String observacoes,
        @JsonProperty("placa") String placa,
        @JsonProperty("origem") String origem,
        @JsonProperty("parcelas") List<ParcelaDTO> parcelas,
        @JsonProperty("rateio") List<RateioItem> rateio) {}
