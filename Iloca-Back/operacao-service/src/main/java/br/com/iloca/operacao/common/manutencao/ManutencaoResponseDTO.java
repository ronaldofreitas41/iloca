package br.com.iloca.operacao.common.manutencao;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.math.BigDecimal;
import java.time.LocalDate;

@Serdeable
public record ManutencaoResponseDTO(
        @JsonProperty("id") String id,
        @JsonProperty("pneus") Object pneus,
        @JsonProperty("osNum") String osNum,
        @JsonProperty("finStatus") String finStatus,
        @JsonProperty("eqId") String eqId,
        @JsonProperty("eqLbl") String eqLbl,
        @JsonProperty("placa") String placa,
        @JsonProperty("tipo") String tipo,
        @JsonProperty("en") LocalDate en,
        @JsonProperty("sa") LocalDate sa,
        @JsonProperty("km") BigDecimal km,
        @JsonProperty("hr") BigDecimal hr,
        @JsonProperty("pkm") BigDecimal pkm,
        @JsonProperty("phr") BigDecimal phr,
        @JsonProperty("custo") String custo,
        @JsonProperty("status") String status,
        @JsonProperty("resp") String resp,
        @JsonProperty("ob") String ob,
        @JsonProperty("lancs") Object lancs,
        @JsonProperty("checklist") Object checklist,
        @JsonProperty("fotos") Object fotos) {}
