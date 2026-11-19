package br.com.iloca.operacao.common.medicao;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Serdeable
public record MedicaoResponseDTO(
        @JsonProperty("id") Long id,
        @JsonProperty("contrato_id") Long contratoId,
        @JsonProperty("modalidade") String modalidade,
        @JsonProperty("papel") String papel,
        @JsonProperty("medicao_principal_id") Long medicaoPrincipalId,
        @JsonProperty("data_vencimento") LocalDate dataVencimento,
        @JsonProperty("desconto_percentual") BigDecimal descontoPercentual,
        @JsonProperty("desconto_valor") BigDecimal descontoValor,
        @JsonProperty("valor_original") BigDecimal valorOriginal,
        @JsonProperty("corretor_nome") String corretorNome,
        @JsonProperty("corretor_valor") BigDecimal corretorValor,
        @JsonProperty("valor_excedente") BigDecimal valorExcedente,
        @JsonProperty("aprovado_em") LocalDateTime aprovadoEm,
        @JsonProperty("aprovado_por") String aprovadoPor,
        @JsonProperty("numero") String numero,
        @JsonProperty("placas") Object placas,
        @JsonProperty("tipo_cobranca") String tipoCobranca,
        @JsonProperty("dias_mes") Integer diasMes,
        @JsonProperty("valor") BigDecimal valor,
        @JsonProperty("terceiro") Boolean terceiro,
        @JsonProperty("valor_terceiro") BigDecimal valorTerceiro,
        @JsonProperty("horas_extras") BigDecimal horasExtras,
        @JsonProperty("data_medicao") LocalDateTime dataMedicao,
        @JsonProperty("parceiro") String parceiro,
        @JsonProperty("observacoes") String observacoes,
        @JsonProperty("status") String status,
        @JsonProperty("periodo") String periodo,
        @JsonProperty("valor_hora_extra") BigDecimal valorHoraExtra,
        @JsonProperty("conta_recebimento_id") Long contaRecebimentoId,
        @JsonProperty("obs_internas") String obsInternas,
        @JsonProperty("cliente_id") String clienteId,
        @JsonProperty("empresa_emitente_id") Long empresaEmitenteId,
        @JsonProperty("vendas") Object vendas,
        @JsonProperty("obra") String obra,
        @JsonProperty("cliente_nome") String clienteNome) {}
