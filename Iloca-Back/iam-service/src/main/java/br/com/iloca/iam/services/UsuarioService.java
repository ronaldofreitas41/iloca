package br.com.iloca.iam.services;

import br.com.iloca.iam.auth.PermissoesCatalogo;
import br.com.iloca.iam.auth.Senhas;
import br.com.iloca.iam.common.empresa.Empresa;
import br.com.iloca.iam.common.perfil.Perfil;
import br.com.iloca.iam.common.usuario.Usuario;
import br.com.iloca.iam.common.usuario.UsuarioRequestDTO;
import br.com.iloca.iam.common.usuario.UsuarioResponseDTO;
import br.com.iloca.iam.repositories.EmpresaRepository;
import br.com.iloca.iam.repositories.PerfilRepository;
import br.com.iloca.iam.repositories.UsuarioRepository;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.FuncaoPlano;
import br.com.iloca.shared.security.Perfis;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Json;
import io.micronaut.http.HttpStatus;
import io.micronaut.transaction.annotation.Transactional;
import jakarta.inject.Singleton;

import java.util.List;

/**
 * Usuários da empresa, geridos pelo ADMIN dela. Garantias:
 * - a empresa do usuário é sempre a do JWT do ADMIN (nunca do payload);
 * - ADMIN não cria/edita/exclui ADMIN nem SUPER_ADMIN e não altera o próprio perfil (sem escalada de privilégio);
 * - as permissões só podem ser chaves do catálogo.
 */
@Singleton
public class UsuarioService {

    private final UsuarioRepository usuarios;
    private final PerfilRepository perfis;
    private final Auditor auditor;
    private final Json json;
    private final EmpresaRepository empresas;
    private final PlanoService planos;

    public UsuarioService(UsuarioRepository usuarios, PerfilRepository perfis, Auditor auditor, Json json,
                          EmpresaRepository empresas, PlanoService planos) {
        this.planos = planos;
        this.empresas = empresas;
        this.usuarios = usuarios;
        this.perfis = perfis;
        this.auditor = auditor;
        this.json = json;
    }

    static void exigirAdmin(Sessao s) {
        if (!s.admin()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Somente o administrador da empresa pode gerenciar usuários.");
        }
    }

    @Transactional
    public List<UsuarioResponseDTO> listar(Sessao s) {
        exigirAdmin(s);
        return usuarios.findByEmpresaIdOrderByIdDesc(s.tenant()).stream().map(this::responder).toList();
    }

    @Transactional
    public UsuarioResponseDTO buscar(Sessao s, Long id) {
        exigirAdmin(s);
        return responder(carregar(s, id));
    }

    /** Limite de usuários definido na criação da empresa (inclui o ADMIN). Nulo = sem limite. */
    static void exigirVaga(Empresa empresa, long usuariosAtuais) {
        Integer limite = empresa.getMaxUsuarios();
        if (limite != null && usuariosAtuais >= limite) {
            throw ApiException.conflito("Limite de usuários da empresa atingido (" + usuariosAtuais + " de " + limite + "). Solicite ampliação do plano.");
        }
    }

    @Transactional
    public UsuarioResponseDTO criar(Sessao s, UsuarioRequestDTO r) {
        exigirAdmin(s);
        if (r.nome() == null || r.nome().isBlank() || r.login() == null || r.login().isBlank()) {
            throw ApiException.invalido("Informe nome, login e senha.");
        }
        Senhas.validarForca(r.senha());
        String perfil = perfilPermitido(r.perfil() == null || r.perfil().isBlank() ? "OPERACIONAL" : r.perfil().trim());
        String login = r.login().trim();
        if (usuarios.existsByLogin(login)) throw ApiException.conflito("Este login já está em uso.");
        Empresa empresa = empresas.findById(s.tenant()).orElseThrow(() -> ApiException.naoEncontrado("Empresa não encontrada."));
        exigirVaga(empresa, usuarios.countByEmpresaId(s.tenant()));

        Usuario u = new Usuario();
        u.setEmpresaId(s.tenant()); // sempre a empresa do ADMIN logado
        u.setNome(r.nome().trim());
        u.setLogin(login);
        u.setSenha(Senhas.hash(r.senha()));
        u.setPerfil(perfil);
        u.setPermissoes(json.paraTexto(permissoesIniciais(s.tenant(), perfil, r.permissoes())));
        if (r.ativo() != null) u.setAtivo(r.ativo());
        Usuario salvo = usuarios.save(u);
        auditor.registrar(s, "CRIAR", "usuarios", salvo.getId(), "Usuário " + login + " perfil " + perfil);
        return responder(salvo);
    }

    @Transactional
    public UsuarioResponseDTO atualizar(Sessao s, Long id, UsuarioRequestDTO r) {
        exigirAdmin(s);
        Usuario u = carregar(s, id);
        boolean proprio = u.getId().equals(s.usuarioId());
        boolean alvoPrivilegiado = Perfis.ADMIN.equals(u.getPerfil());
        if (alvoPrivilegiado && !proprio) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Não é possível alterar outro administrador.");
        }
        if (r.nome() != null && !r.nome().isBlank()) u.setNome(r.nome().trim());
        if (r.login() != null && !r.login().isBlank() && !r.login().trim().equals(u.getLogin())) {
            if (usuarios.existsByLogin(r.login().trim())) throw ApiException.conflito("Este login já está em uso.");
            u.setLogin(r.login().trim());
        }
        if (proprio) {
            // o administrador não altera o próprio perfil, permissões nem se desativa
            if ((r.perfil() != null && !r.perfil().equals(u.getPerfil())) || r.permissoes() != null || Boolean.FALSE.equals(r.ativo())) {
                throw new ApiException(HttpStatus.FORBIDDEN, "Você não pode alterar o próprio perfil, permissões ou status.");
            }
        } else {
            if (r.perfil() != null && !r.perfil().isBlank()) {
                String perfil = perfilPermitido(r.perfil().trim());
                u.setPerfil(perfil);
                if (r.permissoes() == null) u.setPermissoes(json.paraTexto(permissoesIniciais(s.tenant(), perfil, null)));
            }
            if (r.permissoes() != null) u.setPermissoes(json.paraTexto(PermissoesCatalogo.validar(r.permissoes())));
            if (r.ativo() != null) u.setAtivo(r.ativo());
        }
        if (r.senha() != null && !r.senha().isBlank()) {
            Senhas.validarForca(r.senha());
            u.setSenha(Senhas.hash(r.senha()));
            u.setSenhaProvisoria(!proprio); // senha definida pelo ADMIN para outro usuário é provisória
        }
        Usuario salvo = usuarios.update(u);
        auditor.registrar(s, "EDITAR", "usuarios", id, "Usuário " + salvo.getLogin());
        return responder(salvo);
    }

    @Transactional
    public void excluir(Sessao s, Long id) {
        exigirAdmin(s);
        Usuario u = carregar(s, id);
        if (u.getId().equals(s.usuarioId())) throw ApiException.conflito("Você não pode excluir o próprio usuário.");
        if (Perfis.ADMIN.equals(u.getPerfil())) throw new ApiException(HttpStatus.FORBIDDEN, "Não é possível excluir um administrador.");
        usuarios.deleteById(id);
        auditor.registrar(s, "EXCLUIR", "usuarios", id, "Usuário " + u.getLogin());
    }

    /** Carrega sempre com o tenant da sessão: ID de outra empresa vira 404. */
    private Usuario carregar(Sessao s, Long id) {
        return usuarios.findByIdAndEmpresaId(id, s.tenant())
                .orElseThrow(() -> ApiException.naoEncontrado("Usuário não encontrado."));
    }

    /** O ADMIN só atribui perfis não privilegiados. */
    private String perfilPermitido(String perfil) {
        String p = perfil.toUpperCase();
        if (Perfis.ADMIN.equals(p) || Perfis.SUPER_ADMIN.equals(p)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Perfil privilegiado não pode ser atribuído por esta rota.");
        }
        return perfil;
    }

    private List<String> permissoesIniciais(Long empresaId, String perfil, List<String> explicitas) {
        if (explicitas != null) return PermissoesCatalogo.validar(explicitas);
        return perfis.findByEmpresaIdAndNome(empresaId, perfil)
                .map(Perfil::getPermissoes)
                .map(t -> lista(json.paraObjeto(t)))
                .orElseGet(PermissoesCatalogo::padrao);
    }

    @SuppressWarnings("unchecked")
    private static List<String> lista(Object o) {
        return o instanceof List<?> l ? (List<String>) l : List.of();
    }

    /** Permissões efetivas do usuário (as gravadas ou o padrão). */
    public List<String> permissoesDe(Usuario u) {
        Object o = json.paraObjeto(u.getPermissoes());
        return o == null ? PermissoesCatalogo.padrao() : lista(o);
    }

    public UsuarioResponseDTO responder(Usuario u) {
        return responder(u, null, null, null);
    }

    /** Usuário logado: leva também o que o plano da empresa dele não inclui. */
    public UsuarioResponseDTO responderLogado(Usuario u) {
        Empresa e = u.getEmpresaId() == null ? null : empresas.findById(u.getEmpresaId()).orElse(null);
        if (e == null) return responder(u, null, List.of(), List.of());
        List<String> bloqueios = planos.bloqueios(e);
        return responder(u, e.getPlano(), bloqueios,
                PermissoesCatalogo.todas().stream().filter(c -> !FuncaoPlano.permite(bloqueios, c)).toList());
    }

    private UsuarioResponseDTO responder(Usuario u, String plano, List<String> bloqueios, List<String> chavesBloqueadas) {
        return new UsuarioResponseDTO(u.getId(), u.getEmpresaId(), u.getNome(), u.getLogin(), u.getPerfil(),
                permissoesDe(u), u.getAtivo(), u.getSenhaProvisoria(), u.getUltimoAcesso(), u.getCriadoEm(),
                plano, bloqueios, chavesBloqueadas);
    }
}
