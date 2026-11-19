package br.com.iloca.operacao.common.mobilizacao;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Serdeable
public record MobilizacaoResponseDTO(
        @JsonProperty("id") Long id,
        @JsonProperty("placa") String placa,
        @JsonProperty("horimetro") BigDecimal horimetro,
        @JsonProperty("numero") String numero,
        @JsonProperty("equipamento_id") Long equipamentoId,
        @JsonProperty("contrato_id") Long contratoId,
        @JsonProperty("tipo") String tipo,
        @JsonProperty("data") LocalDate data,
        @JsonProperty("local_origem") String localOrigem,
        @JsonProperty("local_destino") String localDestino,
        @JsonProperty("km") BigDecimal km,
        @JsonProperty("responsavel") String responsavel,
        @JsonProperty("observacoes") String observacoes,
        @JsonProperty("criado_em") LocalDateTime criadoEm,
        @JsonProperty("atualizado_em") LocalDateTime atualizadoEm,
        @JsonProperty("checklist_id") String checklistId,
        @JsonProperty("checklists") Object checklists,
        @JsonProperty("estepe") String estepe,
        @JsonProperty("fotos") Object fotos,
        @JsonProperty("pneus_por_eixo") Object pneusPorEixo,
        @JsonProperty("ciclo") String ciclo,
        @JsonProperty("data_chegada") LocalDate dataChegada,
        @JsonProperty("status") String status,
        @JsonProperty("marca_modelo") String marcaModelo,
        @JsonProperty("ano") String ano,
        @JsonProperty("tipo_equipamento") String tipoEquipamento,
        @JsonProperty("contratante") String contratante) {}
