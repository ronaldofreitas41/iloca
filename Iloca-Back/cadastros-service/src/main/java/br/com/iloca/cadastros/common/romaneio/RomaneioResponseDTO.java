package br.com.iloca.cadastros.common.romaneio;

import br.com.iloca.cadastros.common.pneu.PneuResponseDTO;
import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Serdeable
public record RomaneioResponseDTO(
        @JsonProperty("id") Long id,
        @JsonProperty("numero") String numero,
        @JsonProperty("reformadora") String reformadora,
        @JsonProperty("data_saida") LocalDate dataSaida,
        @JsonProperty("previsao_retorno") LocalDate previsaoRetorno,
        @JsonProperty("status") String status,
        @JsonProperty("observacoes") String observacoes,
        @JsonProperty("criado_por") String criadoPor,
        @JsonProperty("criado_em") LocalDateTime criadoEm,
        @JsonProperty("retornado_em") LocalDateTime retornadoEm,
        /** Sempre presente, mesmo vazia: a tela percorre a lista. */
        @JsonInclude(JsonInclude.Include.ALWAYS) @JsonProperty("itens") List<Item> itens) {

    @Serdeable
    public record Item(
            @JsonProperty("id") Long id,
            @JsonProperty("pneu_id") String pneuId,
            @JsonProperty("resultado") String resultado,
            @JsonProperty("pct_borracha") Integer pctBorracha,
            @JsonProperty("valor_reforma") BigDecimal valorReforma,
            @JsonProperty("pneu") PneuResponseDTO pneu) {}
}
