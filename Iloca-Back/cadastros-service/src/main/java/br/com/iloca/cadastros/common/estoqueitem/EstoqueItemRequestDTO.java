package br.com.iloca.cadastros.common.estoqueitem;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** Corpo de criação/edição. Campos ausentes não alteram o registro; empresa_id nunca é aceito do cliente. */
@Serdeable
public record EstoqueItemRequestDTO(
        @JsonProperty("codigo") String codigo,
        @JsonProperty("descricao") String descricao,
        @JsonProperty("categoria") String categoria,
        @JsonProperty("unidade") String unidade,
        @JsonProperty("quantidade") Object quantidade,
        @JsonProperty("estoque_minimo") Object estoqueMinimo,
        @JsonProperty("custo_unitario") Object custoUnitario,
        @JsonProperty("localizacao") String localizacao,
        @JsonProperty("ativo") Object ativo,
        @JsonProperty("criado_em") Object criadoEm,
        @JsonProperty("atualizado_em") Object atualizadoEm,
        @JsonProperty("tabela_venda") String tabelaVenda,
        @JsonProperty("margem") String margem,
        @JsonProperty("nf_num") String nfNum,
        @JsonProperty("finalidade") String finalidade,
        @JsonProperty("margem_perda") String margemPerda) {}
