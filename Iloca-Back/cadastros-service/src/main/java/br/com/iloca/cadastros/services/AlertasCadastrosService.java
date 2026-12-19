package br.com.iloca.cadastros.services;

import br.com.iloca.shared.report.ConsultaJdbc;
import br.com.iloca.shared.security.Acao;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Hoje;
import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import jakarta.inject.Singleton;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/** Fatia do painel Gestão à vista que pertence ao cadastros: documentos da frota e pneus pendentes. */
@Singleton
public class AlertasCadastrosService {

    private static final int DIAS_DOCUMENTOS = 10;

    @Serdeable
    public record Documento(
            @JsonProperty("equipamentoId") String equipamentoId,
            @JsonProperty("placa") String placa,
            @JsonProperty("documento") String documento,
            @JsonProperty("vencimento") LocalDate vencimento,
            @JsonProperty("diasParaVencer") long diasParaVencer) {}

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

    @Serdeable
    public record Pneus(
            @JsonProperty("pneus") List<PendenciaPneu> pneus,
            @JsonProperty("romaneios") List<Romaneio> romaneios) {}

    private final ConsultaJdbc jdbc;

    public AlertasCadastrosService(ConsultaJdbc jdbc) {
        this.jdbc = jdbc;
    }

    /** Documentos (cronotacógrafo, Inmetro, licença ANTT e outros) vencidos ou que vencem em até 10 dias. */
    public List<Documento> documentos(Sessao s) {
        Long tenant = s.exigir("frota", Acao.VER);
        LocalDate hoje = Hoje.data();
        LocalDate fimJanela = hoje.plusDays(DIAS_DOCUMENTOS);
        LocalDate exclusivo = fimJanela.plusDays(1);
        List<Documento> saida = new ArrayList<>();
        for (Map<String, Object> e : jdbc.linhas("""
                SELECT id, placa, cronotacografo_venc, inmetro_venc, outros_nome, outros_venc, vencimento_licenca_antt
                FROM equipamentos WHERE empresa_id = ? AND lower(coalesce(status, '')) <> 'vendido'
                  AND (cronotacografo_venc < ? OR inmetro_venc < ? OR outros_venc < ? OR vencimento_licenca_antt < ?)
                ORDER BY placa""", tenant, exclusivo, exclusivo, exclusivo, exclusivo)) {
            String id = String.valueOf(e.get("id"));
            String placa = e.get("placa") == null ? null : String.valueOf(e.get("placa"));
            String outros = e.get("outros_nome") == null || String.valueOf(e.get("outros_nome")).isBlank() ? "Outros" : String.valueOf(e.get("outros_nome"));
            adicionar(saida, id, placa, "Cronotacógrafo", e.get("cronotacografo_venc"), hoje, fimJanela);
            adicionar(saida, id, placa, "Inmetro", e.get("inmetro_venc"), hoje, fimJanela);
            adicionar(saida, id, placa, outros, e.get("outros_venc"), hoje, fimJanela);
            adicionar(saida, id, placa, "Licença ANTT", e.get("vencimento_licenca_antt"), hoje, fimJanela);
        }
        saida.sort((a, b) -> a.vencimento().compareTo(b.vencimento()));
        return saida;
    }

    private static void adicionar(List<Documento> saida, String id, String placa, String nome, Object data, LocalDate hoje, LocalDate fimJanela) {
        // Data em branco = documento sem controle: não gera alerta.
        if (data == null || String.valueOf(data).isBlank()) return;
        // Colunas podem vir como data ou data/hora ("2026-01-31 00:00:00"): usa só a data.
        LocalDate d = LocalDate.parse(String.valueOf(data).trim().substring(0, 10));
        if (d.isAfter(fimJanela)) return;
        saida.add(new Documento(id, placa, nome, d, ChronoUnit.DAYS.between(hoje, d)));
    }

    /** Pneus aguardando lançamento de entrada (troca em OS) e romaneios de reforma em aberto. */
    public Pneus pneus(Sessao s) {
        Long tenant = s.exigir("pneus", Acao.VER);
        List<PendenciaPneu> pneus = new ArrayList<>();
        for (Map<String, Object> p : jdbc.linhas("SELECT id, os_num, placa FROM pneu_pendencias WHERE empresa_id = ? AND status = 'pendente' ORDER BY id DESC", tenant)) {
            pneus.add(new PendenciaPneu(String.valueOf(p.get("id")), (String) p.get("os_num"), (String) p.get("placa")));
        }
        List<Romaneio> romaneios = new ArrayList<>();
        for (Map<String, Object> r : jdbc.linhas("SELECT id, numero, reformadora, previsao_retorno FROM romaneios WHERE empresa_id = ? AND status = 'aberto' ORDER BY id DESC", tenant)) {
            romaneios.add(new Romaneio(String.valueOf(r.get("id")), (String) r.get("numero"), (String) r.get("reformadora"),
                    r.get("previsao_retorno") == null ? null : LocalDate.parse(String.valueOf(r.get("previsao_retorno")))));
        }
        return new Pneus(pneus, romaneios);
    }
}
