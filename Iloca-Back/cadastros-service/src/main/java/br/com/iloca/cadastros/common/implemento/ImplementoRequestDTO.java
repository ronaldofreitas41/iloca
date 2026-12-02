package br.com.iloca.cadastros.common.implemento;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** Corpo de criação/edição. Campos ausentes não alteram o registro; empresa_id nunca é aceito do cliente. */
@Serdeable
public record ImplementoRequestDTO(
        @JsonProperty("numero") String numero,
        @JsonProperty("equipamento_id") Object equipamentoId,
        @JsonProperty("placa") String placa,
        @JsonProperty("marca") String marca,
        @JsonProperty("modelo") String modelo,
        @JsonProperty("ano") String ano,
        @JsonProperty("niev") String niev,
        @JsonProperty("descricao") String descricao,
        @JsonProperty("valor_aquisicao") Object valorAquisicao,
        @JsonProperty("data_aquisicao") Object dataAquisicao,
        @JsonProperty("situacao_financeira") String situacaoFinanceira,
        @JsonProperty("modalidade_financiamento") String modalidadeFinanciamento,
        @JsonProperty("banco_financiamento") String bancoFinanciamento,
        @JsonProperty("tipo_parcela") String tipoParcela,
        @JsonProperty("quantidade_parcelas") Object quantidadeParcelas,
        @JsonProperty("financiamento_gerado") Object financiamentoGerado,
        @JsonProperty("criado_em") Object criadoEm,
        @JsonProperty("valor_entrada") Object valorEntrada,
        @JsonProperty("parcelas") Object parcelas) {}
