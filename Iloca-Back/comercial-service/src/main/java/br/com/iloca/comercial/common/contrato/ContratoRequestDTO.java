package br.com.iloca.comercial.common.contrato;

import br.com.iloca.comercial.common.contratoequipamento.ContratoEquipamentoRequestDTO;
import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.util.List;

/** Corpo de criação/edição. Campos ausentes não alteram o registro; empresa_id nunca é aceito do cliente. */
@Serdeable
public record ContratoRequestDTO(
        @JsonProperty("empresa_emitente_id") Object empresaEmitenteId,
        @JsonProperty("cliente_id") Object clienteId,
        @JsonProperty("equipamento_id") Object equipamentoId,
        @JsonProperty("numero") String numero,
        @JsonProperty("descricao") String descricao,
        @JsonProperty("data_inicio") Object dataInicio,
        @JsonProperty("data_fim") Object dataFim,
        @JsonProperty("valor") Object valor,
        @JsonProperty("status") String status,
        @JsonProperty("ciclo_medicao") String cicloMedicao,
        @JsonProperty("proposta_id") String propostaId,
        @JsonProperty("contratante") String contratante,
        @JsonProperty("obra") String obra,
        @JsonProperty("aprovado_por") String aprovadoPor,
        @JsonProperty("aprovado_em") Object aprovadoEm,
        @JsonProperty("observacoes") String observacoes,
        @JsonProperty("criado_em") Object criadoEm,
        @JsonProperty("atualizado_em") Object atualizadoEm,
        /** Quando informada, substitui a lista de equipamentos do contrato. */
        @JsonProperty("equipamentos") List<ContratoEquipamentoRequestDTO> equipamentos,
        /** "aprovar", "reabrir" ou "renovar". */
        @JsonProperty("acao") String acao) {}
