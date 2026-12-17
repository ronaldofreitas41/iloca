package br.com.iloca.operacao.services;

import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.report.ConsultaJdbc;
import br.com.iloca.shared.report.Relatorio;
import br.com.iloca.shared.report.Relatorios;
import br.com.iloca.shared.report.Relatorios.Periodo;
import br.com.iloca.shared.security.Acao;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Json;
import jakarta.inject.Singleton;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import static br.com.iloca.shared.report.Relatorios.GERAL;
import static br.com.iloca.shared.report.Relatorios.arredondar;
import static br.com.iloca.shared.report.Relatorios.col;
import static br.com.iloca.shared.report.Relatorios.montar;
import static br.com.iloca.shared.report.Relatorios.txt;

/** Relatórios baseados em medições (faturamento e lucro sobre parceiros). */
@Singleton
public class RelatorioOperacaoService {

    private final ConsultaJdbc jdbc;
    private final Json json;

    public RelatorioOperacaoService(ConsultaJdbc jdbc, Json json) {
        this.jdbc = jdbc;
        this.json = json;
    }

    public Relatorio gerar(Sessao s, String tipo, String inicio, String fim) {
        Long tenant = s.exigir("relatorios", Acao.VER);
        // cada relatório tem o seu interruptor em Permissões ("rel:<tipo>")
        s.exigirAcao(br.com.iloca.shared.security.AcoesPermissao.relatorio(String.valueOf(tipo)), "gerar este relatório");
        Periodo p = Relatorios.periodo(inicio, fim);
        return switch (tipo == null ? "" : tipo) {
            case "faturamento" -> faturamento(tenant, p);
            case "lucro-parceiros" -> lucroParceiros(tenant, p);
            case "resultado-placa" -> receitaPlaca(tenant, p);
            default -> throw ApiException.naoEncontrado("Relatório inexistente neste serviço: " + tipo);
        };
    }

    /** Medições aprovadas do contratante no período. */
    private Relatorio faturamento(Long t, Periodo p) {
        List<Map<String, Object>> linhas = new ArrayList<>();
        for (Map<String, Object> m : jdbc.linhas("""
                SELECT data_medicao, numero, cliente_nome, parceiro, placas, valor FROM medicoes
                WHERE empresa_id = ? AND status = 'aprovado' AND papel = 'contratante'
                  AND data_medicao >= ? AND data_medicao < ? ORDER BY data_medicao, id""", t, p.inicio(), p.fimExclusivo())) {
            Map<String, Object> l = new LinkedHashMap<>();
            l.put("empresa", GERAL);
            l.put("data", m.get("data_medicao"));
            l.put("numero", txt(m.get("numero")));
            Object cliente = m.get("cliente_nome") != null && !String.valueOf(m.get("cliente_nome")).isBlank() ? m.get("cliente_nome") : m.get("parceiro");
            l.put("cliente", txt(cliente));
            l.put("placas", placas(m.get("placas")));
            l.put("valor", m.get("valor"));
            linhas.add(l);
        }
        return montar("Faturamento por período",
                List.of(col("empresa", "Empresa"), col("data", "Data", "data"), col("numero", "Medição"), col("cliente", "Cliente"),
                        col("placas", "Placas"), col("valor", "Valor", "moeda")),
                linhas, List.of("valor"));
    }

    /** Lucro sobre parceiros: contratante − repasse ao parceiro − corretor. */
    private Relatorio lucroParceiros(Long t, Periodo p) {
        List<Map<String, Object>> linhas = new ArrayList<>();
        for (Map<String, Object> m : jdbc.linhas("""
                SELECT m.parceiro, m.data_medicao, m.numero, m.valor, COALESCE(m.valor_terceiro, 0) AS repasse,
                       COALESCE(m.corretor_valor, 0) + COALESCE(p.corretor, 0) AS corretor
                FROM medicoes m
                LEFT JOIN (SELECT medicao_principal_id, SUM(corretor_valor) AS corretor FROM medicoes
                           WHERE empresa_id = ? AND papel = 'parceiro' AND status = 'aprovado' GROUP BY medicao_principal_id) p
                       ON p.medicao_principal_id = m.id
                WHERE m.empresa_id = ? AND m.status = 'aprovado' AND m.papel = 'contratante' AND m.parceiro IS NOT NULL
                  AND m.data_medicao >= ? AND m.data_medicao < ? ORDER BY m.data_medicao, m.id""", t, t, p.inicio(), p.fimExclusivo())) {
            double faturado = ((Number) m.get("valor")).doubleValue();
            double repasse = ((Number) m.get("repasse")).doubleValue();
            double corretor = ((Number) m.get("corretor")).doubleValue();
            Map<String, Object> l = new LinkedHashMap<>();
            l.put("empresa", GERAL);
            l.put("parceiro", txt(m.get("parceiro")));
            l.put("data", m.get("data_medicao"));
            l.put("numero", txt(m.get("numero")));
            l.put("faturado", faturado);
            l.put("repasse", repasse);
            l.put("corretor", arredondar(corretor));
            l.put("lucro", arredondar(faturado - repasse - corretor));
            linhas.add(l);
        }
        return montar("Resultado sobre parceiros",
                List.of(col("empresa", "Empresa"), col("parceiro", "Parceiro"), col("data", "Data", "data"), col("numero", "Medição"),
                        col("faturado", "Faturado", "moeda"), col("repasse", "Repasse parceiro", "moeda"),
                        col("corretor", "Corretor", "moeda"), col("lucro", "Resultado", "moeda")),
                linhas, List.of("faturado", "repasse", "corretor", "lucro"));
    }

    /**
     * Receita por placa: medições aprovadas do contratante no período, uma linha por placa.
     * Placas sem valor próprio na medição dividem o que sobra do valor da medição em partes iguais.
     * O front junta isto com as despesas por placa (financeiro) no "Resultado por placa".
     */
    private Relatorio receitaPlaca(Long t, Periodo p) {
        List<Map<String, Object>> linhas = new ArrayList<>();
        for (Map<String, Object> m : jdbc.linhas("""
                SELECT data_medicao, numero, cliente_nome, parceiro, placas, valor FROM medicoes
                WHERE empresa_id = ? AND status = 'aprovado' AND papel = 'contratante'
                  AND data_medicao >= ? AND data_medicao < ? ORDER BY data_medicao, id""", t, p.inicio(), p.fimExclusivo())) {
            Object bruto = m.get("placas") == null ? null : json.paraObjeto(String.valueOf(m.get("placas")));
            if (!(bruto instanceof List<?> itens) || itens.isEmpty()) continue;
            double total = Relatorios.numero(m.get("valor"));
            double comValor = 0;
            int semValor = 0;
            for (Object o : itens) {
                double v = o instanceof Map<?, ?> mp ? Relatorios.numero(mp.get("valor")) : 0;
                if (v > 0) comValor += v; else semValor++;
            }
            double parte = semValor > 0 ? Math.max(total - comValor, 0) / semValor : 0;
            Object cliente = m.get("cliente_nome") != null && !String.valueOf(m.get("cliente_nome")).isBlank() ? m.get("cliente_nome") : m.get("parceiro");
            for (Object o : itens) {
                String placa = o instanceof Map<?, ?> mp ? String.valueOf(mp.get("placa")) : String.valueOf(o);
                String chave = placa.replaceAll("[^A-Za-z0-9]", "").toUpperCase(java.util.Locale.ROOT);
                if (chave.isEmpty() || chave.equals("NULL")) continue;
                double v = o instanceof Map<?, ?> mp ? Relatorios.numero(mp.get("valor")) : 0;
                Map<String, Object> l = new LinkedHashMap<>();
                l.put("empresa", GERAL);
                l.put("placa", chave);
                l.put("data", m.get("data_medicao"));
                l.put("numero", txt(m.get("numero")));
                l.put("cliente", txt(cliente));
                l.put("valor", arredondar(v > 0 ? v : parte));
                linhas.add(l);
            }
        }
        return montar("Receita por placa",
                List.of(col("placa", "Placa"), col("data", "Data", "data"), col("numero", "Medição"), col("cliente", "Cliente"), col("valor", "Valor", "moeda")),
                linhas, List.of("valor"));
    }

    @SuppressWarnings("unchecked")
    private String placas(Object bruto) {
        Object lista = bruto == null ? null : json.paraObjeto(String.valueOf(bruto));
        if (!(lista instanceof List<?> itens)) return "-";
        List<String> nomes = new ArrayList<>();
        for (Object o : itens) {
            if (o instanceof Map<?, ?> m && m.get("placa") != null) nomes.add(String.valueOf(m.get("placa")));
        }
        return nomes.isEmpty() ? "-" : String.join(", ", nomes);
    }
}
