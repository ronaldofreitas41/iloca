package br.com.iloca.financeiro.common.contareceber;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** Corpo de criação/edição. Campos ausentes não alteram o registro; empresa_id nunca é aceito do cliente. */
@Serdeable
public record ContaReceberRequestDTO(
        @JsonProperty("data_vencimento") Object dataVencimento,
        @JsonProperty("vencimento_original") Object vencimentoOriginal,
        @JsonProperty("data_recebimento") Object dataRecebimento,
        @JsonProperty("conta_banco_id") String contaBancoId,
        @JsonProperty("medicao_id") Object medicaoId,
        @JsonProperty("prejuizo_id") Object prejuizoId,
        @JsonProperty("venda_id") String vendaId,
        @JsonProperty("numero") String numero,
        @JsonProperty("contrato_id") String contratoId,
        @JsonProperty("cliente") String cliente,
        @JsonProperty("competencia") String competencia,
        @JsonProperty("valor_total") Object valorTotal,
        @JsonProperty("status") String status,
        @JsonProperty("observacoes") String observacoes,
        @JsonProperty("data_emissao") Object dataEmissao,
        @JsonProperty("criado_em") Object criadoEm,
        @JsonProperty("atualizado_em") Object atualizadoEm) {}
