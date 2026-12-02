package br.com.iloca.operacao.common.mobilizacao;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** Corpo de criação/edição. Campos ausentes não alteram o registro; empresa_id nunca é aceito do cliente. */
@Serdeable
public record MobilizacaoRequestDTO(
        @JsonProperty("placa") String placa,
        @JsonProperty("horimetro") Object horimetro,
        @JsonProperty("numero") String numero,
        @JsonProperty("equipamento_id") Object equipamentoId,
        @JsonProperty("contrato_id") Object contratoId,
        @JsonProperty("tipo") String tipo,
        @JsonProperty("data") Object data,
        @JsonProperty("local_origem") String localOrigem,
        @JsonProperty("local_destino") String localDestino,
        @JsonProperty("km") Object km,
        @JsonProperty("responsavel") String responsavel,
        @JsonProperty("observacoes") String observacoes,
        @JsonProperty("criado_em") Object criadoEm,
        @JsonProperty("atualizado_em") Object atualizadoEm,
        @JsonProperty("checklist_id") String checklistId,
        @JsonProperty("checklists") Object checklists,
        @JsonProperty("estepe") String estepe,
        @JsonProperty("fotos") Object fotos,
        @JsonProperty("pneus_por_eixo") Object pneusPorEixo,
        @JsonProperty("ciclo") String ciclo,
        @JsonProperty("data_chegada") Object dataChegada,
        @JsonProperty("status") String status,
        @JsonProperty("marca_modelo") String marcaModelo,
        @JsonProperty("ano") String ano,
        @JsonProperty("tipo_equipamento") String tipoEquipamento,
        @JsonProperty("contratante") String contratante,
        @JsonProperty("venda_avaria") Object vendaAvaria) {}
