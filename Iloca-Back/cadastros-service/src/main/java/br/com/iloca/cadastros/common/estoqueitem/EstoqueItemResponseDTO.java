package br.com.iloca.cadastros.common.estoqueitem;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Serdeable
public record EstoqueItemResponseDTO(
        @JsonProperty("id") Long id,
        @JsonProperty("codigo") String codigo,
        @JsonProperty("descricao") String descricao,
        @JsonProperty("categoria") String categoria,
        @JsonProperty("unidade") String unidade,
        @JsonProperty("quantidade") BigDecimal quantidade,
        @JsonProperty("estoque_minimo") BigDecimal estoqueMinimo,
        @JsonProperty("custo_unitario") BigDecimal custoUnitario,
        @JsonProperty("localizacao") String localizacao,
        @JsonProperty("ativo") Boolean ativo,
        @JsonProperty("criado_em") LocalDateTime criadoEm,
        @JsonProperty("atualizado_em") LocalDateTime atualizadoEm,
        @JsonProperty("tabela_venda") String tabelaVenda,
        @JsonProperty("margem") String margem,
        @JsonProperty("nf_num") String nfNum,
        @JsonProperty("finalidade") String finalidade,
        @JsonProperty("margem_perda") String margemPerda) {}
