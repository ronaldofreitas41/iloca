package br.com.iloca.cadastros.common.implemento;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Serdeable
public record ImplementoResponseDTO(
        @JsonProperty("id") Long id,
        @JsonProperty("numero") String numero,
        @JsonProperty("equipamento_id") Long equipamentoId,
        @JsonProperty("placa") String placa,
        @JsonProperty("marca") String marca,
        @JsonProperty("modelo") String modelo,
        @JsonProperty("ano") String ano,
        @JsonProperty("niev") String niev,
        @JsonProperty("descricao") String descricao,
        @JsonProperty("valor_aquisicao") BigDecimal valorAquisicao,
        @JsonProperty("data_aquisicao") LocalDate dataAquisicao,
        @JsonProperty("situacao_financeira") String situacaoFinanceira,
        @JsonProperty("modalidade_financiamento") String modalidadeFinanciamento,
        @JsonProperty("banco_financiamento") String bancoFinanciamento,
        @JsonProperty("tipo_parcela") String tipoParcela,
        @JsonProperty("quantidade_parcelas") Integer quantidadeParcelas,
        @JsonProperty("financiamento_gerado") Boolean financiamentoGerado,
        @JsonProperty("criado_em") LocalDateTime criadoEm,
        @JsonProperty("valor_entrada") java.math.BigDecimal valorEntrada) {}
