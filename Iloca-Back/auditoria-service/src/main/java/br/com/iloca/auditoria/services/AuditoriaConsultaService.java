package br.com.iloca.auditoria.services;

import br.com.iloca.auditoria.common.auditoria.AuditoriaPaginaDTO;
import br.com.iloca.auditoria.common.auditoria.AuditoriaResponseDTO;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.data.connection.annotation.Connectable;
import io.micronaut.http.HttpStatus;
import jakarta.inject.Singleton;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;

/**
 * Consulta da trilha com filtros e paginação (usuário, módulo, ação, período, texto livre).
 * ADMIN enxerga somente a própria empresa; SUPER_ADMIN, todas. Os valores são sempre parâmetros do SQL.
 */
@Singleton
public class AuditoriaConsultaService {

    private static final int LIMITE_MAXIMO = 5000;
    private static final String ESCAPE = " ESCAPE E'\\\\'";

    private final DataSource dataSource;

    public AuditoriaConsultaService(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    @Connectable
    public AuditoriaPaginaDTO consultar(Sessao s, String usuario, String modulo, String acao, String inicio, String fim,
                                        String busca, Integer pagina, Integer limite) {
        if (!s.admin() && !s.superAdmin()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "A auditoria é exclusiva para administradores.");
        }
        int lim = Math.min(Math.max(limite == null ? 50 : limite, 1), LIMITE_MAXIMO);
        int pag = Math.max(pagina == null ? 1 : pagina, 1);

        List<String> condicoes = new ArrayList<>();
        List<Object> params = new ArrayList<>();
        if (!s.superAdmin()) {
            condicoes.add("empresa_id = ?");
            params.add(s.tenant());
        }
        String tenant = condicoes.isEmpty() ? "TRUE" : condicoes.get(0);
        List<Object> paramsTenant = new ArrayList<>(params);

        if (preenchido(usuario)) { condicoes.add("usuario_nome = ?"); params.add(usuario.trim()); }
        if (preenchido(modulo)) { condicoes.add("modulo = ?"); params.add(modulo.trim()); }
        if (preenchido(acao)) { condicoes.add("acao = ?"); params.add(acao.trim()); }
        LocalDate de = data(inicio, "inicio");
        LocalDate ate = data(fim, "fim");
        if (de != null) { condicoes.add("criado_em >= ?"); params.add(Timestamp.valueOf(de.atStartOfDay())); }
        if (ate != null) { condicoes.add("criado_em < ?"); params.add(Timestamp.valueOf(ate.plusDays(1).atStartOfDay())); }
        if (preenchido(busca)) {
            String like = "%" + busca.trim().replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
            condicoes.add("(descricao ILIKE ?" + ESCAPE + " OR usuario_nome ILIKE ?" + ESCAPE
                    + " OR modulo ILIKE ?" + ESCAPE + " OR acao ILIKE ?" + ESCAPE + ")");
            for (int i = 0; i < 4; i++) params.add(like);
        }
        String onde = condicoes.isEmpty() ? "TRUE" : String.join(" AND ", condicoes);

        try (Connection c = dataSource.getConnection()) {
            long total = escalar(c, "SELECT COUNT(*) FROM auditoria WHERE " + onde, params);
            List<Object> paramsPagina = new ArrayList<>(params);
            paramsPagina.add(lim);
            paramsPagina.add((long) (pag - 1) * lim);
            List<AuditoriaResponseDTO> registros = new ArrayList<>();
            try (PreparedStatement ps = c.prepareStatement(
                    "SELECT id, empresa_id, usuario_id, usuario_nome, acao, modulo, registro_id, descricao, criado_em "
                            + "FROM auditoria WHERE " + onde + " ORDER BY id DESC LIMIT ? OFFSET ?")) {
                vincular(ps, paramsPagina);
                try (ResultSet rs = ps.executeQuery()) {
                    while (rs.next()) {
                        registros.add(new AuditoriaResponseDTO(rs.getLong("id"), (Long) rs.getObject("empresa_id"),
                                (Long) rs.getObject("usuario_id"), rs.getString("usuario_nome"), rs.getString("acao"),
                                rs.getString("modulo"), rs.getString("registro_id"), rs.getString("descricao"),
                                rs.getTimestamp("criado_em").toLocalDateTime()));
                    }
                }
            }
            return new AuditoriaPaginaDTO(registros, total, pag, lim, new AuditoriaPaginaDTO.Filtros(
                    distintos(c, "usuario_nome", tenant, paramsTenant),
                    distintos(c, "modulo", tenant, paramsTenant),
                    distintos(c, "acao", tenant, paramsTenant)));
        } catch (SQLException e) {
            throw new IllegalStateException("Falha ao consultar a auditoria", e);
        }
    }

    private static boolean preenchido(String s) {
        return s != null && !s.isBlank();
    }

    private static LocalDate data(String valor, String campo) {
        if (!preenchido(valor)) return null;
        try {
            return LocalDate.parse(valor.trim());
        } catch (DateTimeParseException e) {
            throw ApiException.invalido("Data inválida em " + campo + " (use AAAA-MM-DD).");
        }
    }

    private static long escalar(Connection c, String sql, List<Object> params) throws SQLException {
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            vincular(ps, params);
            try (ResultSet rs = ps.executeQuery()) {
                rs.next();
                return rs.getLong(1);
            }
        }
    }

    private static List<String> distintos(Connection c, String coluna, String tenant, List<Object> params) throws SQLException {
        List<String> valores = new ArrayList<>();
        try (PreparedStatement ps = c.prepareStatement("SELECT DISTINCT " + coluna + " FROM auditoria WHERE " + tenant
                + " AND " + coluna + " IS NOT NULL ORDER BY 1")) {
            vincular(ps, params);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) valores.add(rs.getString(1));
            }
        }
        return valores;
    }

    private static void vincular(PreparedStatement ps, List<Object> params) throws SQLException {
        for (int i = 0; i < params.size(); i++) ps.setObject(i + 1, params.get(i));
    }
}
