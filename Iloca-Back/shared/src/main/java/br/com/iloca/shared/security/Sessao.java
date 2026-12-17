package br.com.iloca.shared.security;

import br.com.iloca.shared.error.ApiException;
import io.micronaut.http.HttpStatus;
import io.micronaut.security.authentication.Authentication;

import java.util.Collection;
import java.util.HashSet;
import java.util.Set;

/** Dados do usuário autenticado, lidos exclusivamente das claims do JWT validado. */
public record Sessao(Long usuarioId, Long empresaId, String perfil, String nome, Set<String> permissoes) {

    public static Sessao de(Authentication auth) {
        if (auth == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Sessão expirada. Entre novamente.");
        }
        var attrs = auth.getAttributes();
        Set<String> permissoes = new HashSet<>();
        if (attrs.get("permissoes") instanceof Collection<?> lista) {
            lista.forEach(p -> permissoes.add(String.valueOf(p)));
        }
        return new Sessao(
                numero(attrs.get("sub") != null ? attrs.get("sub") : auth.getName()),
                numero(attrs.get("empresaId")),
                String.valueOf(attrs.getOrDefault("perfil", "")),
                String.valueOf(attrs.getOrDefault("nome", "")),
                permissoes);
    }

    private static Long numero(Object valor) {
        if (valor == null) return null;
        try {
            return Long.valueOf(String.valueOf(valor));
        } catch (NumberFormatException e) {
            return null;
        }
    }

    public boolean superAdmin() { return Perfis.SUPER_ADMIN.equals(perfil); }

    public boolean admin() { return Perfis.ADMIN.equals(perfil); }

    /** Empresa do token. SUPER_ADMIN não pertence a nenhuma empresa e não acessa dados de negócio. */
    public Long tenant() {
        if (empresaId == null) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Este perfil não tem acesso a dados de empresa.");
        }
        return empresaId;
    }

    public static String chave(String recurso, Acao acao) {
        return switch (acao) {
            case VER -> recurso;
            case CRIAR -> recurso + ":criar";
            case EDITAR -> recurso + ":editar";
            case EXCLUIR -> recurso + ":excluir";
        };
    }

    public boolean pode(String recurso, Acao acao) {
        if (superAdmin()) return false;
        if (admin()) return true;
        return permissoes.contains(chave(recurso, acao));
    }

    /**
     * Ação específica de um módulo (ex.: "pneus:romaneio", "corretores:valores", "rel:faturamento").
     * ADMIN pode todas; os demais só as concedidas em Permissões.
     */
    public boolean podeAcao(String chave) {
        if (superAdmin()) return false;
        return admin() || permissoes.contains(chave);
    }

    /** Valida a ação específica no backend e devolve o tenant da sessão. */
    public Long exigirAcao(String chave, String oQue) {
        Long tenant = tenant();
        if (!podeAcao(chave)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Seu usuário não tem permissão para " + oQue + ". Peça ao administrador para liberar em Permissões.");
        }
        return tenant;
    }

    /** Valida a permissão no backend e devolve o tenant da sessão. */
    public Long exigir(String recurso, Acao acao) {
        Long tenant = tenant();
        if (!pode(recurso, acao)) {
            String verbo = switch (acao) {
                case VER -> "acessar";
                case CRIAR -> "criar registros em";
                case EDITAR -> "criar ou alterar registros em";
                case EXCLUIR -> "excluir registros em";
            };
            throw new ApiException(HttpStatus.FORBIDDEN, acao == Acao.EXCLUIR
                    ? "Seu usuário não tem permissão para excluir registros neste módulo. Peça ao administrador para liberar em Permissões."
                    : "Seu usuário não tem permissão para " + verbo + " este módulo.");
        }
        return tenant;
    }
}
