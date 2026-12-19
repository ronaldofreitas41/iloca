package br.com.iloca.financeiro.services;

import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.report.ConsultaJdbc;
import br.com.iloca.shared.report.Relatorio;
import br.com.iloca.shared.report.Relatorios;
import br.com.iloca.shared.report.Relatorios.Periodo;
import br.com.iloca.shared.security.Acao;
import br.com.iloca.shared.security.Sessao;
import jakarta.inject.Singleton;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import static br.com.iloca.shared.report.Relatorios.GERAL;
import static br.com.iloca.shared.report.Relatorios.arredondar;
import static br.com.iloca.shared.report.Relatorios.col;
import static br.com.iloca.shared.report.Relatorios.montar;
import static br.com.iloca.shared.report.Relatorios.txt;

/** Relatórios financeiros da empresa logada (contas a pagar, a receber, lucro, clientes e parceiros). */
@Singleton
public class RelatorioFinanceiroService {

    private final ConsultaJdbc jdbc;

    public RelatorioFinanceiroService(ConsultaJdbc jdbc) {
        this.jdbc = jdbc;
    }

    public Relatorio gerar(Sessao s, String tipo, String inicio, String fim, String placa) {
        Long tenant = s.exigir("relatorios", Acao.VER);
        // cada relatório tem o seu interruptor em Permissões ("rel:<tipo>")
        s.exigirAcao(br.com.iloca.shared.security.AcoesPermissao.relatorio(String.valueOf(tipo)), "gerar este relatório");
        Periodo p = Relatorios.periodo(inicio, fim);
        return switch (tipo == null ? "" : tipo) {
            case "a-pagar" -> aPagar(tenant, p);
            case "a-receber" -> aReceber(tenant, p);
            case "pagar-receber" -> pagarReceber(tenant, p);
            case "lucro-empresa" -> lucro(tenant, p);
            case "clientes" -> clientes(tenant, p);
            case "parceiros" -> parceiros(tenant, p);
            case "despesa-placa", "resultado-placa" -> despesaPlaca(tenant, p, placa);
            default -> throw ApiException.naoEncontrado("Relatório inexistente neste serviço: " + tipo);
        };
    }

    private List<Map<String, Object>> linhasAPagar(Long t, Periodo p) {
        List<Map<String, Object>> saida = new ArrayList<>();
        for (Map<String, Object> d : jdbc.linhas("""
                SELECT data_vencimento AS vencimento, num_desp AS numero, descricao, fornecedor, valor
                FROM despesas WHERE empresa_id = ? AND status_disp = 'pendente'
                  AND data_vencimento >= ? AND data_vencimento < ? ORDER BY data_vencimento, id""", t, p.inicio(), p.fimExclusivo())) {
            Map<String, Object> l = new LinkedHashMap<>();
            l.put("empresa", GERAL);
            l.put("vencimento", d.get("vencimento"));
            l.put("numero", txt(d.get("numero")));
            l.put("descricao", txt(d.get("descricao")));
            l.put("fornecedor", txt(d.get("fornecedor")));
            l.put("valor", d.get("valor"));
            saida.add(l);
        }
        return saida;
    }

    private List<Map<String, Object>> linhasAReceber(Long t, Periodo p) {
        List<Map<String, Object>> saida = new ArrayList<>();
        for (Map<String, Object> c : jdbc.linhas("""
                SELECT data_vencimento AS vencimento, numero, cliente, status, valor_total AS valor
                FROM contas_receber WHERE empresa_id = ? AND status IN ('pendente', 'remarcado', 'atrasado')
                  AND data_vencimento >= ? AND data_vencimento < ? ORDER BY data_vencimento, id""", t, p.inicio(), p.fimExclusivo())) {
            Map<String, Object> l = new LinkedHashMap<>();
            l.put("empresa", GERAL);
            l.put("vencimento", c.get("vencimento"));
            l.put("numero", txt(c.get("numero")));
            l.put("cliente", txt(c.get("cliente")));
            l.put("status", txt(c.get("status")));
            l.put("valor", c.get("valor"));
            saida.add(l);
        }
        return saida;
    }

    private Relatorio aPagar(Long t, Periodo p) {
        return montar("Contas a pagar no período",
                List.of(col("empresa", "Empresa"), col("vencimento", "Vencimento", "data"), col("numero", "Nº"),
                        col("descricao", "Descrição"), col("fornecedor", "Fornecedor"), col("valor", "Valor", "moeda")),
                linhasAPagar(t, p), List.of("valor"));
    }

    private Relatorio aReceber(Long t, Periodo p) {
        return montar("Contas a receber no período",
                List.of(col("empresa", "Empresa"), col("vencimento", "Vencimento", "data"), col("numero", "Nº"),
                        col("cliente", "Cliente"), col("status", "Status"), col("valor", "Valor", "moeda")),
                linhasAReceber(t, p), List.of("valor"));
    }

    private Relatorio pagarReceber(Long t, Periodo p) {
        List<Map<String, Object>> linhas = new ArrayList<>();
        for (Map<String, Object> r : linhasAReceber(t, p)) {
            double v = ((Number) r.get("valor")).doubleValue();
            Map<String, Object> l = new LinkedHashMap<>();
            l.put("empresa", GERAL); l.put("vencimento", r.get("vencimento")); l.put("tipo", "A receber");
            l.put("numero", r.get("numero")); l.put("descricao", r.get("cliente"));
            l.put("receber", v); l.put("pagar", 0.0); l.put("saldo", v);
            linhas.add(l);
        }
        for (Map<String, Object> r : linhasAPagar(t, p)) {
            double v = ((Number) r.get("valor")).doubleValue();
            Map<String, Object> l = new LinkedHashMap<>();
            l.put("empresa", GERAL); l.put("vencimento", r.get("vencimento")); l.put("tipo", "A pagar");
            l.put("numero", r.get("numero")); l.put("descricao", r.get("descricao"));
            l.put("receber", 0.0); l.put("pagar", v); l.put("saldo", -v);
            linhas.add(l);
        }
        linhas.sort(Comparator.comparing(l -> String.valueOf(l.get("vencimento"))));
        return montar("A pagar e a receber (juntos)",
                List.of(col("empresa", "Empresa"), col("vencimento", "Vencimento", "data"), col("tipo", "Tipo"),
                        col("numero", "Nº"), col("descricao", "Descrição"), col("receber", "A receber", "moeda"),
                        col("pagar", "A pagar", "moeda"), col("saldo", "Saldo", "moeda")),
                linhas, List.of("receber", "pagar", "saldo"));
    }

    /**
     * Despesas (pagas e pendentes) lançadas com placa, pela competência (ou vencimento, se não houver).
     * A placa é comparada sem espaços e hífen, para "ABC-1D23" e "abc1d23" somarem juntas.
     */
    private Relatorio despesaPlaca(Long t, Periodo p, String placa) {
        String filtro = placa == null ? "" : placa.replaceAll("[^A-Za-z0-9]", "").toUpperCase(Locale.ROOT);
        List<Map<String, Object>> linhas = new ArrayList<>();
        for (Map<String, Object> d : jdbc.linhas("""
                SELECT * FROM (
                  SELECT UPPER(REGEXP_REPLACE(COALESCE(r.placa, d.placa), '[^A-Za-z0-9]', '', 'g')) AS placa,
                    COALESCE(data_competencia, data_vencimento) AS data, num_desp AS numero, descricao, categoria, fornecedor,
                    status_disp AS status,
                    ROUND((CASE WHEN status_disp = 'pago' THEN COALESCE(valor_pago, valor) ELSE valor END)
                          * COALESCE(r.valor / NULLIF(r.total, 0), 1), 2) AS valor, id
                  FROM despesas d
                  LEFT JOIN LATERAL (
                    SELECT x.placa, x.valor, SUM(x.valor) OVER () AS total
                    FROM jsonb_to_recordset(d.rateio::jsonb) AS x(placa text, valor numeric)
                  ) r ON TRUE
                  WHERE empresa_id = ? AND status_disp <> 'cancelado'
                ) d
                WHERE d.placa <> '' AND d.data >= ? AND d.data < ? AND (? = '' OR d.placa = ?)
                ORDER BY d.placa, d.data, d.id""", t, p.inicio(), p.fimExclusivo(), filtro, filtro)) {
            Map<String, Object> l = new LinkedHashMap<>();
            l.put("empresa", GERAL);
            l.put("placa", txt(d.get("placa")));
            l.put("data", d.get("data"));
            l.put("numero", txt(d.get("numero")));
            l.put("descricao", txt(d.get("descricao")));
            l.put("categoria", txt(d.get("categoria")));
            l.put("fornecedor", txt(d.get("fornecedor")));
            l.put("status", txt(d.get("status")));
            l.put("valor", d.get("valor"));
            linhas.add(l);
        }
        return montar("Despesas por placa",
                List.of(col("placa", "Placa"), col("data", "Data", "data"), col("numero", "Nº"), col("descricao", "Descrição"),
                        col("categoria", "Categoria"), col("fornecedor", "Fornecedor"), col("status", "Status"), col("valor", "Valor", "moeda")),
                linhas, List.of("valor"));
    }

    /** Lucro em regime de caixa: o que foi recebido menos o que foi pago no período. */
    private Relatorio lucro(Long t, Periodo p) {
        double recebido = jdbc.numero("""
                SELECT COALESCE(SUM(valor_total), 0) FROM contas_receber
                WHERE empresa_id = ? AND status = 'pago' AND data_recebimento >= ? AND data_recebimento < ?""",
                t, p.inicio(), p.fimExclusivo());
        double pago = jdbc.numero("""
                SELECT COALESCE(SUM(COALESCE(valor_pago, valor)), 0) FROM despesas
                WHERE empresa_id = ? AND status_disp = 'pago' AND data_pagamento >= ? AND data_pagamento < ?""",
                t, p.inicio(), p.fimExclusivo());
        Map<String, Object> l = new LinkedHashMap<>();
        l.put("empresa", GERAL);
        l.put("recebido", arredondar(recebido));
        l.put("pago", arredondar(pago));
        l.put("lucro", arredondar(recebido - pago));
        return montar("Resultado (recebido − pago, regime de caixa)",
                List.of(col("empresa", "Empresa"), col("recebido", "Recebido", "moeda"), col("pago", "Pago", "moeda"), col("lucro", "Resultado", "moeda")),
                List.of(l), List.of("recebido", "pago", "lucro"));
    }

    /** Por cliente: faturado (medições), recebido no período, em aberto e inadimplente. */
    private Relatorio clientes(Long t, Periodo p) {
        List<Map<String, Object>> linhas = new ArrayList<>();
        for (Map<String, Object> c : jdbc.linhas("""
                SELECT cliente,
                  COUNT(DISTINCT CASE WHEN medicao_id IS NOT NULL AND data_emissao >= ? AND data_emissao < ? THEN medicao_id END) AS medicoes,
                  COALESCE(SUM(CASE WHEN medicao_id IS NOT NULL AND data_emissao >= ? AND data_emissao < ? THEN valor_total END), 0) AS faturado,
                  COALESCE(SUM(CASE WHEN status = 'pago' AND data_recebimento >= ? AND data_recebimento < ? THEN valor_total END), 0) AS recebido,
                  COALESCE(SUM(CASE WHEN status IN ('pendente', 'remarcado') THEN valor_total END), 0) AS aberto,
                  COALESCE(SUM(CASE WHEN status = 'atrasado' THEN valor_total END), 0) AS atrasado
                FROM contas_receber WHERE empresa_id = ? GROUP BY cliente ORDER BY cliente""",
                p.inicio(), p.fimExclusivo(), p.inicio(), p.fimExclusivo(), p.inicio(), p.fimExclusivo(), t)) {
            Map<String, Object> l = new LinkedHashMap<>();
            l.put("empresa", GERAL);
            l.put("cliente", txt(c.get("cliente")));
            l.put("medicoes", c.get("medicoes"));
            l.put("faturado", c.get("faturado"));
            l.put("recebido", c.get("recebido"));
            l.put("aberto", c.get("aberto"));
            l.put("atrasado", c.get("atrasado"));
            linhas.add(l);
        }
        return montar("Clientes (faturado, recebido, em aberto e inadimplente)",
                List.of(col("cliente", "Cliente"), col("medicoes", "Medições", "numero"), col("faturado", "Faturado", "moeda"),
                        col("recebido", "Recebido no período", "moeda"), col("aberto", "Em aberto", "moeda"), col("atrasado", "Inadimplente", "moeda")),
                linhas, List.of("medicoes", "faturado", "recebido", "aberto", "atrasado"));
    }

    /** Por parceiro (fornecedor de medições): medido, pago no período e saldo a pagar. */
    private Relatorio parceiros(Long t, Periodo p) {
        List<Map<String, Object>> linhas = new ArrayList<>();
        for (Map<String, Object> d : jdbc.linhas("""
                SELECT fornecedor AS parceiro,
                  COALESCE(SUM(CASE WHEN origem = 'medicao' AND data_competencia >= ? AND data_competencia < ? THEN valor END), 0) AS medido,
                  COALESCE(SUM(CASE WHEN status_disp = 'pago' AND data_pagamento >= ? AND data_pagamento < ? THEN COALESCE(valor_pago, valor) END), 0) AS pago,
                  COALESCE(SUM(CASE WHEN status_disp = 'pendente' THEN valor END), 0) AS aberto
                FROM despesas WHERE empresa_id = ? AND fornecedor IS NOT NULL AND status_disp <> 'cancelado'
                GROUP BY fornecedor HAVING BOOL_OR(origem = 'medicao') ORDER BY fornecedor""",
                p.inicio(), p.fimExclusivo(), p.inicio(), p.fimExclusivo(), t)) {
            Map<String, Object> l = new LinkedHashMap<>();
            l.put("empresa", GERAL);
            l.put("parceiro", txt(d.get("parceiro")));
            l.put("medido", d.get("medido"));
            l.put("pago", d.get("pago"));
            l.put("aberto", d.get("aberto"));
            linhas.add(l);
        }
        return montar("Parceiros (medições, pagamentos e saldo a pagar)",
                List.of(col("parceiro", "Parceiro"), col("medido", "Medido no período", "moeda"), col("pago", "Pago no período", "moeda"),
                        col("aberto", "A pagar (em aberto)", "moeda")),
                linhas, List.of("medido", "pago", "aberto"));
    }
}
