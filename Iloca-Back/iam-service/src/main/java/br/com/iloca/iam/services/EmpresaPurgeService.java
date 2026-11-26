package br.com.iloca.iam.services;

import io.micronaut.data.connection.annotation.Connectable;
import jakarta.inject.Singleton;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

/**
 * Apaga, numa única transação, tudo que pertence a uma empresa: as linhas de toda tabela dos schemas iloca_*
 * que tenha a coluna empresa_id (os filhos sem essa coluna saem por ON DELETE CASCADE), depois usuários,
 * perfis e a própria empresa. Se qualquer passo falhar, nada é apagado.
 */
@Singleton
public class EmpresaPurgeService {

    private static final Logger LOG = LoggerFactory.getLogger(EmpresaPurgeService.class);

    private static final String TABELAS_COM_EMPRESA = """
            SELECT c.table_schema, c.table_name
              FROM information_schema.columns c
              JOIN information_schema.tables t
                ON t.table_schema = c.table_schema AND t.table_name = c.table_name AND t.table_type = 'BASE TABLE'
             WHERE c.column_name = 'empresa_id'
               AND c.table_schema LIKE 'iloca\\_%'
               AND NOT (c.table_schema = 'iloca_iam' AND c.table_name IN ('usuarios', 'perfis'))
             ORDER BY c.table_schema, c.table_name
            """;

    private final DataSource dataSource;

    public EmpresaPurgeService(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    /** Remove apenas os usuários da empresa. Devolve quantos foram apagados. */
    @Connectable // o DataSource do Micronaut Data só entrega conexão dentro de um contexto
    public int apagarUsuarios(Long empresaId) {
        try (Connection c = dataSource.getConnection(); PreparedStatement ps = c.prepareStatement(
                "DELETE FROM iloca_iam.usuarios WHERE empresa_id = ?")) {
            ps.setLong(1, empresaId);
            return ps.executeUpdate();
        } catch (SQLException e) {
            throw new IllegalStateException("Falha ao apagar os usuários da empresa " + empresaId, e);
        }
    }

    /** Remove a empresa e todos os dados vinculados. Devolve o total de linhas apagadas. */
    @Connectable
    public long apagarEmpresaECascata(Long empresaId) {
        try (Connection c = dataSource.getConnection()) {
            c.setAutoCommit(false);
            try {
                List<String> tabelas = new ArrayList<>();
                try (PreparedStatement ps = c.prepareStatement(TABELAS_COM_EMPRESA); ResultSet rs = ps.executeQuery()) {
                    while (rs.next()) tabelas.add(aspas(rs.getString(1)) + "." + aspas(rs.getString(2)));
                }
                long total = 0;
                // Tabelas filhas sem ON DELETE CASCADE podem exigir mais de uma passada.
                List<String> pendentes = tabelas;
                for (int passada = 0; passada < 5 && !pendentes.isEmpty(); passada++) {
                    List<String> falhas = new ArrayList<>();
                    for (String t : pendentes) {
                        try (PreparedStatement sp = c.prepareStatement("SAVEPOINT p")) {
                            sp.execute();
                        }
                        try (PreparedStatement ps = c.prepareStatement("DELETE FROM " + t + " WHERE empresa_id = ?")) {
                            ps.setLong(1, empresaId);
                            total += ps.executeUpdate();
                            try (PreparedStatement rel = c.prepareStatement("RELEASE SAVEPOINT p")) {
                                rel.execute();
                            }
                        } catch (SQLException e) {
                            try (PreparedStatement rb = c.prepareStatement("ROLLBACK TO SAVEPOINT p")) {
                                rb.execute();
                            }
                            falhas.add(t);
                            if (passada == 4) throw e;
                        }
                    }
                    pendentes = falhas;
                }
                total += executar(c, "DELETE FROM iloca_iam.usuarios WHERE empresa_id = ?", empresaId);
                total += executar(c, "DELETE FROM iloca_iam.perfis WHERE empresa_id = ?", empresaId);
                total += executar(c, "DELETE FROM iloca_iam.empresas WHERE id = ?", empresaId);
                c.commit();
                LOG.info("Empresa {} excluída com {} linha(s) vinculadas em {} tabela(s)", empresaId, total, tabelas.size());
                return total;
            } catch (SQLException | RuntimeException e) {
                c.rollback();
                throw e;
            } finally {
                c.setAutoCommit(true); // a conexão volta ao contexto no estado em que veio
            }
        } catch (SQLException e) {
            throw new IllegalStateException("Falha ao excluir a empresa " + empresaId + " e seus dados", e);
        }
    }

    private static int executar(Connection c, String sql, Long id) throws SQLException {
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setLong(1, id);
            return ps.executeUpdate();
        }
    }

    private static String aspas(String identificador) {
        return "\"" + identificador.replace("\"", "\"\"") + "\"";
    }
}
