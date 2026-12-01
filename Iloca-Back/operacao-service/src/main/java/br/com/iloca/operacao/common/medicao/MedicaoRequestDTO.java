package br.com.iloca.operacao.common.medicao;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** Corpo de criação/edição. Campos ausentes não alteram o registro; empresa_id nunca é aceito do cliente. */
@Serdeable
public record MedicaoRequestDTO(
        @JsonProperty("contrato_id") Object contratoId,
        @JsonProperty("modalidade") String modalidade,
        @JsonProperty("papel") String papel,
        @JsonProperty("medicao_principal_id") Object medicaoPrincipalId,
        @JsonProperty("data_vencimento") Object dataVencimento,
        @JsonProperty("desconto_percentual") Object descontoPercentual,
        @JsonProperty("desconto_valor") Object descontoValor,
        @JsonProperty("valor_original") Object valorOriginal,
        @JsonProperty("corretor_nome") String corretorNome,
        @JsonProperty("corretor_valor") Object corretorValor,
        @JsonProperty("valor_excedente") Object valorExcedente,
        @JsonProperty("aprovado_em") Object aprovadoEm,
        @JsonProperty("aprovado_por") String aprovadoPor,
        @JsonProperty("numero") String numero,
        @JsonProperty("placas") Object placas,
        @JsonProperty("tipo_cobranca") String tipoCobranca,
        @JsonProperty("dias_mes") Object diasMes,
        @JsonProperty("valor") Object valor,
        @JsonProperty("terceiro") Object terceiro,
        @JsonProperty("valor_terceiro") Object valorTerceiro,
        @JsonProperty("horas_extras") Object horasExtras,
        @JsonProperty("data_medicao") Object dataMedicao,
        @JsonProperty("parceiro") String parceiro,
        @JsonProperty("observacoes") String observacoes,
        @JsonProperty("status") String status,
        @JsonProperty("periodo") String periodo,
        @JsonProperty("valor_hora_extra") Object valorHoraExtra,
        @JsonProperty("conta_recebimento_id") Object contaRecebimentoId,
        @JsonProperty("obs_internas") String obsInternas,
        @JsonProperty("cliente_id") String clienteId,
        @JsonProperty("empresa_emitente_id") Object empresaEmitenteId,
        @JsonProperty("vendas") Object vendas,
        @JsonProperty("obra") String obra,
        @JsonProperty("cliente_nome") String clienteNome,
        /** Medição com parceria lançada pela tela: um item por parceiro, cada um vira uma medição própria. */
        @JsonProperty("parceiros_medicao") Object parceirosMedicao) {}
