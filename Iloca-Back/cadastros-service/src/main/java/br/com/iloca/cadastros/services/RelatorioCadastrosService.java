package br.com.iloca.cadastros.services;

import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.report.Coluna;
import br.com.iloca.shared.report.ConsultaJdbc;
import br.com.iloca.shared.report.Relatorio;
import br.com.iloca.shared.report.Relatorios;
import br.com.iloca.shared.security.Acao;
import br.com.iloca.shared.security.Sessao;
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

/** Relatórios de estoque e pneus. */
@Singleton
public class RelatorioCadastrosService {

    private static final Map<String, String> SITUACAO = Map.of(
            "estoque", "Em estoque", "instalado", "Instalado", "reforma", "Em reforma", "vendido", "Vendido", "inutilizado", "Inutilizado",
            "recusado", "Recusado na reforma");
    private static final Map<String, String> MOVIMENTO = Map.of(
            "entrada", "Entrada", "saida_os", "Saída por OS", "saida_inutilizacao", "Saída por inutilização",
            "saida_venda", "Saída por venda", "retorno_estoque", "Retorno ao estoque");

    private final ConsultaJdbc jdbc;

    public RelatorioCadastrosService(ConsultaJdbc jdbc) {
        this.jdbc = jdbc;
    }

    public Relatorio gerar(Sessao s, String tipo, String inicio, String fim) {
        Long tenant = s.exigir("relatorios", Acao.VER);
        // cada relatório tem o seu interruptor em Permissões ("rel:<tipo>")
        s.exigirAcao(br.com.iloca.shared.security.AcoesPermissao.relatorio(String.valueOf(tipo)), "gerar este relatório");
        return switch (tipo == null ? "" : tipo) {
            case "estoque" -> estoque(tenant, true);
            case "estoque-sem-custo" -> estoque(tenant, false);
            case "pneus-estoque" -> pneusEstoque(tenant);
            case "pneus" -> pneus(tenant, Relatorios.periodo(inicio, fim));
            case "frota" -> frota(tenant);
            default -> throw ApiException.naoEncontrado("Relatório inexistente neste serviço: " + tipo);
        };
    }

    /** Número vindo do banco: tabelas migradas do sistema antigo podem trazer texto ("12,5") em vez de numérico. */
    private static double numero(Object v) {
        if (v instanceof Number n) return n.doubleValue();
        if (v == null) return 0;
        try {
            String s = v.toString().trim();
            // "1.234,56" (formato BR) vira 1234.56; "12.5" fica como está
            if (s.contains(",")) s = s.replace(".", "").replace(",", ".");
            return s.isEmpty() ? 0 : Double.parseDouble(s);
        } catch (NumberFormatException e) {
            return 0;
        }
    }

    /** Estoque (posição atual). Sem custo: só quantidades, os valores nem saem do servidor. */
    private Relatorio estoque(Long t, boolean comCusto) {
        List<Map<String, Object>> linhas = new ArrayList<>();
        for (Map<String, Object> i : jdbc.linhas("""
                SELECT codigo, descricao, categoria, finalidade, quantidade, estoque_minimo, custo_unitario FROM estoque
                WHERE empresa_id = ? AND COALESCE(lower(ativo::text), 'true') NOT IN ('false', 'f', '0')
                ORDER BY descricao""", t)) {
            double qtd = numero(i.get("quantidade"));
            double custo = numero(i.get("custo_unitario"));
            Map<String, Object> l = new LinkedHashMap<>();
            l.put("empresa", GERAL);
            l.put("codigo", txt(i.get("codigo")));
            l.put("descricao", txt(i.get("descricao")));
            l.put("categoria", txt(i.get("categoria")));
            l.put("finalidade", "uso".equalsIgnoreCase(txt(i.get("finalidade"))) ? "Interno" : "Venda");
            l.put("quantidade", qtd);
            l.put("minimo", numero(i.get("estoque_minimo")));
            if (comCusto) {
                l.put("custo", custo);
                l.put("total", arredondar(qtd * custo));
            }
            linhas.add(l);
        }
        List<Coluna> colunas = new ArrayList<>(List.of(col("codigo", "Código"), col("descricao", "Descrição"),
                col("categoria", "Categoria"), col("finalidade", "Finalidade"), col("quantidade", "Qtd", "numero"), col("minimo", "Mínimo", "numero")));
        if (!comCusto)
            return montar("Estoque sem custo (posição atual)", colunas, linhas, List.of("quantidade"));
        colunas.add(col("custo", "Custo un.", "moeda"));
        colunas.add(col("total", "Total", "moeda"));
        return montar("Estoque com custo (posição atual)", colunas, linhas, List.of("quantidade", "total"));
    }

    /** Frota (posição atual): um veículo/equipamento por linha. */
    private Relatorio frota(Long t) {
        List<Map<String, Object>> linhas = new ArrayList<>();
        for (Map<String, Object> e : jdbc.linhas("""
                SELECT placa, frota, tipo, marca, modelo, ano, status, km_atual, horimetro, valor_aquisicao, situacao_financeira
                FROM equipamentos WHERE empresa_id = ? ORDER BY placa, frota""", t)) {
            Map<String, Object> l = new LinkedHashMap<>();
            l.put("empresa", GERAL);
            l.put("placa", txt(e.get("placa")));
            l.put("frota", txt(e.get("frota")));
            l.put("tipo", txt(e.get("tipo")));
            l.put("marca", txt(e.get("marca")));
            l.put("modelo", txt(e.get("modelo")));
            l.put("ano", txt(e.get("ano")));
            l.put("status", txt(e.get("status")));
            l.put("km", Relatorios.numero(e.get("km_atual")));
            l.put("horimetro", Relatorios.numero(e.get("horimetro")));
            l.put("situacaoFinanceira", txt(e.get("situacao_financeira")));
            l.put("valor", Relatorios.numero(e.get("valor_aquisicao")));
            l.put("quantidade", 1.0);
            linhas.add(l);
        }
        return montar("Frota (posição atual)",
                List.of(col("placa", "Placa"), col("frota", "Frota"), col("tipo", "Tipo"), col("marca", "Marca"), col("modelo", "Modelo"),
                        col("ano", "Ano"), col("status", "Status"), col("km", "Km", "numero"), col("horimetro", "Horímetro", "numero"),
                        col("situacaoFinanceira", "Situação financeira"), col("valor", "Valor de aquisição", "moeda"),
                        col("quantidade", "Qtd", "numero")),
                linhas, List.of("quantidade", "valor"));
    }

    private Relatorio pneusEstoque(Long t) {
        List<Map<String, Object>> linhas = new ArrayList<>();
        for (Map<String, Object> p : jdbc.linhas("""
                SELECT numero, marca, modelo, medida, condicao, situacao, local, valor FROM pneus
                WHERE empresa_id = ? AND situacao NOT IN ('inutilizado', 'recusado') ORDER BY numero""", t)) {
            Map<String, Object> l = new LinkedHashMap<>();
            l.put("empresa", GERAL);
            l.put("numero", txt(p.get("numero")));
            l.put("marca", txt(p.get("marca")));
            l.put("modelo", txt(p.get("modelo")));
            l.put("medida", txt(p.get("medida")));
            l.put("condicao", txt(p.get("condicao")));
            String sit = String.valueOf(p.get("situacao"));
            l.put("situacao", SITUACAO.getOrDefault(sit, sit));
            l.put("local", txt(p.get("local")));
            l.put("quantidade", 1.0);
            l.put("valor", Relatorios.numero(p.get("valor")));
            linhas.add(l);
        }
        return montar("Pneus em estoque (posição atual)",
                List.of(col("numero", "Pneu nº"), col("marca", "Marca"), col("modelo", "Modelo"), col("medida", "Medida"),
                        col("condicao", "Condição"), col("situacao", "Situação"), col("local", "Local"),
                        col("quantidade", "Qtd", "numero"), col("valor", "Valor", "moeda")),
                linhas, List.of("quantidade", "valor"));
    }

    /** Entradas e saídas no período (o romaneio de reforma não entra). */
    private Relatorio pneus(Long t, Relatorios.Periodo p) {
        List<Map<String, Object>> linhas = new ArrayList<>();
        for (Map<String, Object> m : jdbc.linhas("""
                SELECT h.data, h.tipo, h.pneu_id, h.placa, p.numero, p.marca, p.modelo, p.condicao
                FROM pneus_historico h LEFT JOIN pneus p ON p.id = h.pneu_id AND p.empresa_id = h.empresa_id
                WHERE h.empresa_id = ? AND h.data >= ? AND h.data < ?
                  AND h.tipo NOT LIKE 'romaneio%' AND h.tipo NOT LIKE '%reforma%' ORDER BY h.data, h.id""", t, p.inicio(), p.fimExclusivo())) {
            String tipo = String.valueOf(m.get("tipo"));
            boolean entrada = tipo.equals("entrada") || tipo.equals("retorno_estoque");
            String marca = m.get("marca") == null ? "-" : m.get("marca") + (m.get("modelo") != null ? " " + m.get("modelo") : "");
            Map<String, Object> l = new LinkedHashMap<>();
            l.put("empresa", GERAL);
            l.put("data", m.get("data"));
            l.put("movimento", MOVIMENTO.getOrDefault(tipo, tipo));
            l.put("pneu", m.get("numero") != null ? m.get("numero") : m.get("pneu_id"));
            l.put("marca", marca);
            l.put("condicao", txt(m.get("condicao")));
            l.put("placa", txt(m.get("placa")));
            l.put("entradas", entrada ? 1.0 : 0.0);
            l.put("saidas", entrada ? 0.0 : 1.0);
            linhas.add(l);
        }
        return montar("Pneus: estoque, entradas e saídas",
                List.of(col("data", "Data", "data"), col("movimento", "Movimento"), col("pneu", "Pneu nº"), col("marca", "Marca/modelo"),
                        col("condicao", "Condição"), col("placa", "Placa"), col("entradas", "Entradas", "numero"), col("saidas", "Saídas", "numero")),
                linhas, List.of("entradas", "saidas"));
    }
}
