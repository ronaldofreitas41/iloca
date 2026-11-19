package br.com.iloca.financeiro.common.contareceber;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Serdeable
public record ContaReceberResponseDTO(
        @JsonProperty("id") String id,
        @JsonProperty("data_vencimento") LocalDate dataVencimento,
        @JsonProperty("vencimento_original") LocalDate vencimentoOriginal,
        @JsonProperty("data_recebimento") LocalDate dataRecebimento,
        @JsonProperty("conta_banco_id") String contaBancoId,
        @JsonProperty("medicao_id") Long medicaoId,
        @JsonProperty("prejuizo_id") Long prejuizoId,
        @JsonProperty("venda_id") String vendaId,
        @JsonProperty("numero") String numero,
        @JsonProperty("contrato_id") String contratoId,
        @JsonProperty("cliente") String cliente,
        @JsonProperty("competencia") String competencia,
        @JsonProperty("valor_total") BigDecimal valorTotal,
        @JsonProperty("status") String status,
        @JsonProperty("observacoes") String observacoes,
        @JsonProperty("data_emissao") LocalDateTime dataEmissao,
        @JsonProperty("criado_em") LocalDateTime criadoEm,
        @JsonProperty("atualizado_em") LocalDateTime atualizadoEm) {}
