package br.com.iloca.shared.report;

import io.micronaut.data.connection.annotation.Connectable;
import jakarta.inject.Singleton;

import javax.sql.DataSource;
import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.ResultSetMetaData;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Consultas somente leitura dos relatórios. Todo SQL usa parâmetros (nunca concatena valores) e
 * deve conter o filtro de empresa_id. Datas viram "AAAA-MM-DD" e valores monetários viram números.
 */
@Singleton
@Connectable // o DataSource do Micronaut Data precisa de uma conexão de contexto, mesmo para consultas de leitura
public class ConsultaJdbc {

    private final DataSource dataSource;

    public ConsultaJdbc(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    public List<Map<String, Object>> linhas(String sql, Object... params) {
        try (Connection c = dataSource.getConnection(); PreparedStatement ps = c.prepareStatement(sql)) {
            for (int i = 0; i < params.length; i++) ps.setObject(i + 1, params[i]);
            try (ResultSet rs = ps.executeQuery()) {
                ResultSetMetaData md = rs.getMetaData();
                List<Map<String, Object>> saida = new ArrayList<>();
                while (rs.next()) {
                    Map<String, Object> linha = new LinkedHashMap<>();
                    for (int i = 1; i <= md.getColumnCount(); i++) linha.put(md.getColumnLabel(i).toLowerCase(), converter(rs.getObject(i)));
                    saida.add(linha);
                }
                return saida;
            }
        } catch (SQLException e) {
            throw new IllegalStateException("Falha ao consultar o relatório", e);
        }
    }

    public double numero(String sql, Object... params) {
        List<Map<String, Object>> r = linhas(sql, params);
        if (r.isEmpty()) return 0;
        Object v = r.get(0).values().iterator().next();
        return v instanceof Number n ? n.doubleValue() : 0;
    }

    private static Object converter(Object v) {
        if (v instanceof java.sql.Date d) return d.toLocalDate().toString();
        if (v instanceof Timestamp t) return t.toLocalDateTime().toLocalDate().toString();
        if (v instanceof BigDecimal b) return Relatorios.arredondar(b.doubleValue());
        return v;
    }
}
