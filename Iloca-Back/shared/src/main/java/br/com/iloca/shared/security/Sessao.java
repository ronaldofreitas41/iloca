package br.com.iloca.shared.security;

import br.com.iloca.shared.error.ApiException;
import io.micronaut.http.HttpStatus;
import io.micronaut.security.authentication.Authentication;

import java.util.Collection;
import java.util.HashSet;
import java.util.Set;

/**
 * Dados do usuário autenticado, lidos exclusivamente das claims do JWT validado.
 * {@code bloqueios}: ids das funções ({@link FuncaoPlano}) fora do plano da empresa. Valem para todos os usuários
 * dela, inclusive o ADMIN: a permissão individual só restringe, nunca amplia o plano.
 */
public record Sessao(Long usuarioId, Long empresaId, String perfil, String nome, Set<String> permissoes, Set<String> bloqueios) {

    public static final String CLAIM_BLOQUEIOS = "bloqueios";

    public Sessao(Long usuarioId, Long empresaId, String perfil, String nome, Set<String> permissoes) {
        this(usuarioId, empresaId, perfil, nome, permissoes, Set.of());
    }

    public static Sessao de(Authentication auth) {
        if (auth == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Sessão expirada. Entre novamente.");
        }
        var attrs = auth.getAttributes();
        return new Sessao(
                numero(attrs.get("sub") != null ? attrs.get("sub") : auth.getName()),
                numero(attrs.get("empresaId")),
                String.valueOf(attrs.getOrDefault("perfil", "")),
                String.valueOf(attrs.getOrDefault("nome", "")),
                textos(attrs.get("permissoes")),
                textos(attrs.get(CLAIM_BLOQUEIOS)));
    }

    private static Set<String> textos(Object valor) {
        Set<String> saida = new HashSet<>();
        if (valor instanceof Collection<?> lista) lista.forEach(p -> saida.add(String.valueOf(p)));
        return saida;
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

    /** O plano da empresa inclui a função? */
    public boolean temFuncao(FuncaoPlano funcao) {
        return !bloqueios.contains(funcao.id());
    }

    /** O plano da empresa inclui a chave de permissão? */
    public boolean planoPermite(String chave) {
        return FuncaoPlano.permite(bloqueios, chave);
    }

    /** Recusa o que o plano não inclui e devolve o tenant da sessão. */
    public Long exigirFuncao(FuncaoPlano funcao) {
        Long tenant = tenant();
        if (!temFuncao(funcao)) throw foraDoPlano(funcao.rotulo());
        return tenant;
    }

    private static ApiException foraDoPlano(String oQue) {
        return new ApiException(HttpStatus.FORBIDDEN, "O plano da empresa não inclui " + oQue + ". Fale com o suporte para contratar.");
    }

    public boolean pode(String recurso, Acao acao) {
        if (superAdmin() || !planoPermite(chave(recurso, acao))) return false;
        if (admin()) return true;
        return permissoes.contains(chave(recurso, acao));
    }

    /**
     * Ação específica de um módulo (ex.: "pneus:romaneio", "corretores:valores", "rel:faturamento").
     * ADMIN pode todas; os demais só as concedidas em Permissões.
     */
    public boolean podeAcao(String chave) {
        if (superAdmin() || !planoPermite(chave)) return false;
        return admin() || permissoes.contains(chave);
    }

    /** Valida a ação específica no backend e devolve o tenant da sessão. */
    public Long exigirAcao(String chave, String oQue) {
        Long tenant = tenant();
        if (!planoPermite(chave)) throw foraDoPlano("esta função");
        if (!podeAcao(chave)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Seu usuário não tem permissão para " + oQue + ". Peça ao administrador para liberar em Permissões.");
        }
        return tenant;
    }

    /** Valida a permissão no backend e devolve o tenant da sessão. */
    public Long exigir(String recurso, Acao acao) {
        Long tenant = tenant();
        // na leitura, o texto é o que o front reconhece para não avisar a cada lista que a tela tenta carregar
        if (!planoPermite(chave(recurso, acao))) {
            throw acao == Acao.VER
                    ? new ApiException(HttpStatus.FORBIDDEN, "O plano da empresa não tem permissão para acessar este módulo.")
                    : foraDoPlano("este módulo");
        }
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
