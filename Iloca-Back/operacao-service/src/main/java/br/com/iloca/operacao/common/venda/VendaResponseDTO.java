package br.com.iloca.operacao.common.venda;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Serdeable
public record VendaResponseDTO(
        @JsonProperty("id") String id,
        @JsonProperty("numero") String numero,
        @JsonProperty("cliente") String cliente,
        @JsonProperty("data") LocalDate data,
        @JsonProperty("documento") String documento,
        @JsonProperty("tipo_documento") String tipoDocumento,
        @JsonProperty("contato") String contato,
        @JsonProperty("pagamento") String pagamento,
        @JsonProperty("observacoes") String observacoes,
        @JsonProperty("sub_total") BigDecimal subTotal,
        @JsonProperty("desconto") BigDecimal desconto,
        @JsonProperty("total") BigDecimal total,
        @JsonProperty("status") String status,
        @JsonProperty("faturada") Boolean faturada,
        @JsonProperty("vencimento") LocalDate vencimento,
        @JsonProperty("avaria") Boolean avaria,
        @JsonProperty("em_medicao") Boolean emMedicao,
        @JsonProperty("sinal_medicao") String sinalMedicao,
        @JsonProperty("placa_medicao") String placaMedicao,
        @JsonProperty("fotos") Object fotos,
        @JsonProperty("criado_em") LocalDateTime criadoEm,
        @JsonProperty("atualizado_em") LocalDateTime atualizadoEm) {}
