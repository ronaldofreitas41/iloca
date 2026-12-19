package br.com.iloca.alertas.common.pendencia;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/** Painel Gestão à vista, no formato da tela. Cada bloco só vem preenchido para quem tem acesso ao módulo. */
@Serdeable
public record PendenciasDTO(
        @JsonProperty("manuais") List<Manual> manuais,
        @JsonProperty("medicoesAGerar") List<MedicaoAGerar> medicoesAGerar,
        @JsonProperty("contratos") List<Contrato> contratos,
        @JsonProperty("revisoes") List<Revisao> revisoes,
        @JsonProperty("ajudas") List<br.com.iloca.alertas.clients.FinanceiroClient.AjudaPendente> ajudas,
        @JsonProperty("documentos") List<Documento> documentos,
        @JsonProperty("seguros") List<Seguro> seguros,
        @JsonProperty("pneus") List<PendenciaPneu> pneus,
        @JsonProperty("romaneios") List<Romaneio> romaneios,
        @JsonProperty("os") List<OsAberta> os,
        @JsonProperty("acesso") Map<String, Boolean> acesso) {

    @Serdeable
    public record Manual(
            @JsonProperty("id") String id,
            @JsonProperty("titulo") String titulo,
            @JsonProperty("descricao") String descricao,
            @JsonProperty("vencimento") LocalDate vencimento,
            @JsonProperty("responsavel") String responsavel,
            @JsonProperty("criado_por") String criadoPor,
            @JsonProperty("criado_em") LocalDateTime criadoEm,
            @JsonProperty("remarcacoes") Integer remarcacoes,
            @JsonProperty("remarcada_em") LocalDateTime remarcadaEm,
            @JsonProperty("diasParaVencer") Long diasParaVencer,
            @JsonProperty("podeExcluir") boolean podeExcluir, @JsonProperty("tem_foto") boolean temFoto, @JsonProperty("prioridade") String prioridade) {}

    @Serdeable
    public record MedicaoAGerar(
            @JsonProperty("id") String id,
            @JsonProperty("numero") String numero,
            @JsonProperty("contratante") String contratante,
            @JsonProperty("obra") String obra,
            @JsonProperty("ciclo") String ciclo,
            @JsonProperty("cicloInicio") LocalDate cicloInicio,
            @JsonProperty("cicloFim") LocalDate cicloFim,
            @JsonProperty("diasAtraso") long diasAtraso) {}

    @Serdeable
    public record Contrato(
            @JsonProperty("id") String id,
            @JsonProperty("numero") String numero,
            @JsonProperty("contratante") String contratante,
            @JsonProperty("obra") String obra,
            @JsonProperty("data_fim") LocalDate dataFim,
            @JsonProperty("diasParaVencer") Long diasParaVencer) {}

    @Serdeable
    public record Revisao(
            @JsonProperty("id") String id,
            @JsonProperty("placa") String placa,
            @JsonProperty("equipamento") String equipamento,
            @JsonProperty("tipo") String tipo,
            @JsonProperty("faltaKm") Double faltaKm,
            @JsonProperty("faltaHr") Double faltaHr) {}

    @Serdeable
    public record OsAberta(
            @JsonProperty("id") String id,
            @JsonProperty("os_num") String osNum,
            @JsonProperty("placa") String placa,
            @JsonProperty("tipo") String tipo,
            @JsonProperty("entrada") LocalDate entrada,
            @JsonProperty("diasAberta") long diasAberta) {}

    @Serdeable
    public record Documento(
            @JsonProperty("equipamentoId") String equipamentoId,
            @JsonProperty("placa") String placa,
            @JsonProperty("documento") String documento,
            @JsonProperty("vencimento") LocalDate vencimento,
            @JsonProperty("diasParaVencer") Long diasParaVencer) {}

    @Serdeable
    public record Seguro(
            @JsonProperty("id") String id,
            @JsonProperty("seguradora") String seguradora,
            @JsonProperty("numero_apolice") String numeroApolice,
            @JsonProperty("data_fim") LocalDate dataFim,
            @JsonProperty("diasParaVencer") Long diasParaVencer,
            @JsonProperty("placas") List<String> placas) {}

    @Serdeable
    public record PendenciaPneu(
            @JsonProperty("id") String id,
            @JsonProperty("os_num") String osNum,
            @JsonProperty("placa") String placa) {}

    @Serdeable
    public record Romaneio(
            @JsonProperty("id") String id,
            @JsonProperty("numero") String numero,
            @JsonProperty("reformadora") String reformadora,
            @JsonProperty("previsao_retorno") LocalDate previsaoRetorno) {}
}
