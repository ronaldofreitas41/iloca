package br.com.iloca.auditoria.services;

import br.com.iloca.shared.security.FuncaoPlano;
import br.com.iloca.auditoria.common.auditoria.AuditoriaPaginaDTO;
import br.com.iloca.auditoria.common.auditoria.AuditoriaResponseDTO;
import br.com.iloca.auditoria.common.auditoria.AutoriaDTO;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.security.Acao;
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
import java.time.LocalDateTime;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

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
        if (!s.superAdmin()) s.exigirFuncao(FuncaoPlano.AUDITORIA);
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

    /**
     * Autoria dos registros de um módulo: primeiro CRIAR = criador; último EDITAR = quem alterou por último.
     * Aberta a quem pode acessar o módulo (não só ao ADMIN), sempre restrita à empresa do token.
     */
    @Connectable
    public List<AutoriaDTO> autoria(Sessao s, String modulo) {
        if (!preenchido(modulo)) throw ApiException.invalido("Informe o módulo.");
        Long tenant = s.exigir(modulo.trim(), Acao.VER);
        Map<String, String[]> criado = new LinkedHashMap<>();
        Map<String, String[]> alterado = new HashMap<>();
        try (Connection c = dataSource.getConnection();
             PreparedStatement ps = c.prepareStatement(
                     "SELECT registro_id, acao, usuario_nome, criado_em FROM auditoria "
                             + "WHERE empresa_id = ? AND modulo = ? AND acao IN ('CRIAR','EDITAR') AND registro_id IS NOT NULL ORDER BY id")) {
            ps.setLong(1, tenant);
            ps.setString(2, modulo.trim());
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    String id = rs.getString(1);
                    String[] dado = {rs.getString(3), rs.getTimestamp(4).toLocalDateTime().toString()};
                    if ("CRIAR".equals(rs.getString(2))) criado.putIfAbsent(id, dado);
                    else alterado.put(id, dado);
                }
            }
        } catch (SQLException e) {
            throw new IllegalStateException("Falha ao consultar a autoria", e);
        }
        List<AutoriaDTO> lista = new ArrayList<>();
        for (Map.Entry<String, String[]> e : criado.entrySet()) {
            String[] alt = alterado.get(e.getKey());
            lista.add(new AutoriaDTO(e.getKey(), e.getValue()[0], LocalDateTime.parse(e.getValue()[1]),
                    alt == null ? null : alt[0], alt == null ? null : LocalDateTime.parse(alt[1])));
        }
        return lista;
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
