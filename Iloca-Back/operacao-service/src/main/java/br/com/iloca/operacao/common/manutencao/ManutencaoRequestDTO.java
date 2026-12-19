package br.com.iloca.operacao.common.manutencao;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** Corpo de criação/edição. Campos ausentes não alteram o registro; empresa_id nunca é aceito do cliente. */
@Serdeable
public record ManutencaoRequestDTO(
        @JsonProperty("pneus") Object pneus,
        @JsonProperty("osNum") String osNum,
        @JsonProperty("finStatus") String finStatus,
        @JsonProperty("eqId") String eqId,
        @JsonProperty("eqLbl") String eqLbl,
        @JsonProperty("placa") String placa,
        @JsonProperty("tipo") String tipo,
        @JsonProperty("en") Object en,
        @JsonProperty("sa") Object sa,
        @JsonProperty("km") Object km,
        @JsonProperty("hr") Object hr,
        @JsonProperty("pkm") Object pkm,
        @JsonProperty("phr") Object phr,
        @JsonProperty("custo") String custo,
        @JsonProperty("status") String status,
        @JsonProperty("resp") String resp,
        @JsonProperty("ob") String ob,
        @JsonProperty("lancs") Object lancs,
        @JsonProperty("checklist") Object checklist,
        @JsonProperty("fotos") Object fotos,
        @JsonProperty("planoItens") Object planoItens,
        @JsonProperty("motivo") String motivo) {}
