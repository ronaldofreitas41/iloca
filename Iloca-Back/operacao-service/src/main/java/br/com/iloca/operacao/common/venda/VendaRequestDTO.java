package br.com.iloca.operacao.common.venda;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** Corpo de criação/edição. Campos ausentes não alteram o registro; empresa_id nunca é aceito do cliente. */
@Serdeable
public record VendaRequestDTO(
        @JsonProperty("numero") String numero,
        @JsonProperty("cliente") String cliente,
        @JsonProperty("data") Object data,
        @JsonProperty("documento") String documento,
        @JsonProperty("tipo_documento") String tipoDocumento,
        @JsonProperty("contato") String contato,
        @JsonProperty("pagamento") String pagamento,
        @JsonProperty("observacoes") String observacoes,
        @JsonProperty("sub_total") Object subTotal,
        @JsonProperty("desconto") Object desconto,
        @JsonProperty("total") Object total,
        @JsonProperty("status") String status,
        @JsonProperty("faturada") Object faturada,
        @JsonProperty("vencimento") Object vencimento,
        @JsonProperty("avaria") Object avaria,
        @JsonProperty("em_medicao") Object emMedicao,
        @JsonProperty("sinal_medicao") String sinalMedicao,
        @JsonProperty("placa_medicao") String placaMedicao,
        @JsonProperty("fotos") Object fotos,
        @JsonProperty("criado_em") Object criadoEm,
        @JsonProperty("atualizado_em") Object atualizadoEm) {}
