package br.com.iloca.comercial.common.contrato;

import br.com.iloca.comercial.common.contratoequipamento.ContratoEquipamentoResponseDTO;
import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Serdeable
public record ContratoResponseDTO(
        @JsonProperty("id") Long id,
        @JsonProperty("empresa_emitente_id") Long empresaEmitenteId,
        @JsonProperty("cliente_id") Long clienteId,
        @JsonProperty("equipamento_id") Long equipamentoId,
        @JsonProperty("numero") String numero,
        @JsonProperty("descricao") String descricao,
        @JsonProperty("data_inicio") LocalDate dataInicio,
        @JsonProperty("data_fim") LocalDate dataFim,
        @JsonProperty("valor") BigDecimal valor,
        @JsonProperty("status") String status,
        @JsonProperty("ciclo_medicao") String cicloMedicao,
        @JsonProperty("proposta_id") String propostaId,
        @JsonProperty("contratante") String contratante,
        @JsonProperty("obra") String obra,
        @JsonProperty("aprovado_por") String aprovadoPor,
        @JsonProperty("aprovado_em") LocalDateTime aprovadoEm,
        @JsonProperty("observacoes") String observacoes,
        @JsonProperty("criado_em") LocalDateTime criadoEm,
        @JsonProperty("atualizado_em") LocalDateTime atualizadoEm,
        @JsonProperty("proposta_numero") String propostaNumero,
        /** As listas vêm sempre (mesmo vazias): a tela as percorre. */
        @JsonInclude(JsonInclude.Include.ALWAYS) @JsonProperty("equipamentos") List<ContratoEquipamentoResponseDTO> equipamentos,
        @JsonInclude(JsonInclude.Include.ALWAYS) @JsonProperty("pendencias") List<String> pendencias,
        @JsonInclude(JsonInclude.Include.ALWAYS) @JsonProperty("vencido") boolean vencido) {}
