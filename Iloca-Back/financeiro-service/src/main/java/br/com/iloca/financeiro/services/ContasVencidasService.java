package br.com.iloca.financeiro.services;

import br.com.iloca.shared.security.FuncaoPlano;
import br.com.iloca.financeiro.common.despesa.ContasVencidasDTO;
import br.com.iloca.shared.security.Acao;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Hoje;
import io.micronaut.data.connection.annotation.Connectable;
import jakarta.inject.Singleton;

import javax.sql.DataSource;
import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Alerta de contas: pendentes que vencem em até 10 dias, vencem hoje ou já venceram.
 * Contas a receber marcadas como atrasadas ficam em Inadimplências e não entram aqui.
 */
@Singleton
public class ContasVencidasService {

    private static final int DIAS_ALERTA = 10;

    private final DataSource dataSource;

    public ContasVencidasService(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    @Connectable
    public ContasVencidasDTO consultar(Sessao s) {
        Long tenant = s.exigirFuncao(FuncaoPlano.CONTAS_VENCER);
        boolean pagar = s.pode("contas_pagar", Acao.VER);
        boolean receber = s.pode("contas_receber", Acao.VER);
        LocalDate hoje = Hoje.data();
        LocalDate limite = hoje.plusDays(DIAS_ALERTA);
        try (Connection c = dataSource.getConnection()) {
            List<ContasVencidasDTO.Pagar> despesas = new ArrayList<>();
            if (pagar) {
                try (PreparedStatement ps = c.prepareStatement("""
                        SELECT id, num_desp, descricao, categoria, fornecedor,
                            COALESCE((SELECT string_agg(x->>'placa', ', ') FROM jsonb_array_elements(rateio::jsonb) x), placa) AS placa,
                            data_vencimento, valor FROM despesas
                        WHERE empresa_id = ? AND status_disp = 'pendente' AND data_vencimento IS NOT NULL AND data_vencimento <= ?
                        ORDER BY data_vencimento, id""")) {
                    ps.setLong(1, tenant);
                    ps.setDate(2, Date.valueOf(limite));
                    try (ResultSet rs = ps.executeQuery()) {
                        while (rs.next()) {
                            LocalDate v = rs.getDate("data_vencimento").toLocalDate();
                            despesas.add(new ContasVencidasDTO.Pagar(rs.getLong("id"), rs.getString("num_desp"), rs.getString("descricao"),
                                    rs.getString("categoria"), rs.getString("fornecedor"), rs.getString("placa"), v,
                                    rs.getBigDecimal("valor"), ChronoUnit.DAYS.between(v, hoje)));
                        }
                    }
                }
            }
            List<ContasVencidasDTO.Receber> contas = new ArrayList<>();
            if (receber) {
                try (PreparedStatement ps = c.prepareStatement("""
                        SELECT id, numero, cliente, observacoes, status, data_vencimento, valor_total FROM contas_receber
                        WHERE empresa_id = ? AND status IN ('pendente', 'remarcado') AND data_vencimento IS NOT NULL AND data_vencimento <= ?
                        ORDER BY data_vencimento, id""")) {
                    ps.setLong(1, tenant);
                    ps.setDate(2, Date.valueOf(limite));
                    try (ResultSet rs = ps.executeQuery()) {
                        while (rs.next()) {
                            LocalDate v = rs.getDate("data_vencimento").toLocalDate();
                            BigDecimal valor = rs.getBigDecimal("valor_total");
                            contas.add(new ContasVencidasDTO.Receber(rs.getString("id"), rs.getString("numero"), rs.getString("cliente"),
                                    rs.getString("observacoes"), rs.getString("status"), v, valor, ChronoUnit.DAYS.between(v, hoje)));
                        }
                    }
                }
            }
            return new ContasVencidasDTO(despesas, contas, Map.of("pagar", pagar, "receber", receber));
        } catch (SQLException e) {
            throw new IllegalStateException("Falha ao consultar contas vencidas", e);
        }
    }
}
