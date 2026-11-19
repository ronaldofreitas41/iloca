package br.com.iloca.shared.sequence;

import jakarta.inject.Singleton;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;

/** Numeração automática por empresa e atômica: proximo(empresa, "MED") devolve "MED-000001". */
@Singleton
public class SequenciaService {

    private static final String SQL = """
            INSERT INTO sequencias (empresa_id, nome, ultimo) VALUES (?, ?, 1)
            ON CONFLICT (empresa_id, nome) DO UPDATE SET ultimo = sequencias.ultimo + 1
            RETURNING ultimo
            """;

    private final DataSource dataSource;

    public SequenciaService(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    public String proximo(Long empresaId, String prefixo) {
        try (Connection c = dataSource.getConnection(); PreparedStatement ps = c.prepareStatement(SQL)) {
            ps.setLong(1, empresaId);
            ps.setString(2, prefixo);
            try (ResultSet rs = ps.executeQuery()) {
                rs.next();
                return "%s-%06d".formatted(prefixo, rs.getLong(1));
            }
        } catch (SQLException e) {
            throw new IllegalStateException("Falha ao gerar numeração " + prefixo, e);
        }
    }
}
