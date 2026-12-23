package br.com.iloca.iam.services;

import br.com.iloca.iam.auth.*;
import br.com.iloca.iam.common.empresa.Empresa;
import br.com.iloca.iam.common.usuario.Usuario;
import br.com.iloca.iam.common.usuario.UsuarioResponseDTO;
import br.com.iloca.iam.repositories.EmpresaRepository;
import br.com.iloca.iam.repositories.LoginTentativaRepository;
import br.com.iloca.iam.repositories.UsuarioRepository;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.HttpStatus;
import io.micronaut.transaction.annotation.Transactional;
import jakarta.inject.Singleton;

import java.time.LocalDateTime;

@Singleton
public class AuthService {

    /** Prefixo das falhas de confirmação de senha em login_tentativas (separadas das falhas de login). */
    private static final String PREFIXO_CONFIRMACAO = "#confirmacao:";
    private static final String MSG_INVALIDO = "Login ou senha inválidos.";

    private final UsuarioRepository usuarios;
    private final EmpresaRepository empresas;
    private final LoginTentativaRepository tentativas;
    private final UsuarioService usuarioService;
    private final TokenService tokens;
    private final Auditor auditor;

    public AuthService(UsuarioRepository usuarios, EmpresaRepository empresas, LoginTentativaRepository tentativas,
                       UsuarioService usuarioService, TokenService tokens, Auditor auditor) {
        this.usuarios = usuarios;
        this.empresas = empresas;
        this.tentativas = tentativas;
        this.usuarioService = usuarioService;
        this.tokens = tokens;
        this.auditor = auditor;
    }

    public static String chaveConfirmacao(Sessao s) {
        return PREFIXO_CONFIRMACAO + s.usuarioId();
    }

    // noRollbackFor: a tentativa falha precisa ser gravada mesmo terminando em erro, senão o limite nunca é atingido
    @Transactional(noRollbackFor = ApiException.class)
    public LoginResponseDTO login(LoginRequestDTO r, String ip) {
        String login = r.login() == null ? "" : r.login().trim();
        if (login.isEmpty() || r.senha() == null || r.senha().isEmpty()) {
            throw ApiException.invalido("Login e senha são obrigatórios.");
        }
        if (login.startsWith(PREFIXO_CONFIRMACAO)) throw new ApiException(HttpStatus.UNAUTHORIZED, MSG_INVALIDO);
        Usuario u = usuarios.findByLogin(login).orElse(null);
        // a mesma resposta para login inexistente e senha errada (não revela quais logins existem)
        if (u == null || !Senhas.confere(r.senha(), u.getSenha())) {
            registrar(login, ip, false);
            throw new ApiException(HttpStatus.UNAUTHORIZED, MSG_INVALIDO);
        }
        if (!u.getAtivo()) throw new ApiException(HttpStatus.FORBIDDEN, "Usuário está inativo.");
        if (u.getEmpresaId() != null) {
            Empresa e = empresas.findById(u.getEmpresaId()).orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN, "Empresa não encontrada."));
            if (!Boolean.TRUE.equals(e.getAtivo())) throw new ApiException(HttpStatus.FORBIDDEN, "Empresa inativa.");
        }
        registrar(login, ip, true);
        u.setUltimoAcesso(LocalDateTime.now());
        usuarios.update(u);
        UsuarioResponseDTO dto = usuarioService.responderLogado(u);
        TokenService.Emitido emitido = tokens.emitir(u, dto.permissoes(), dto.bloqueios());
        auditor.registrar(new Sessao(u.getId(), u.getEmpresaId(), u.getPerfil(), u.getNome(), java.util.Set.of()), "LOGIN", "autenticacao", u.getId(), "Login realizado: " + login);
        return new LoginResponseDTO(true, "Login realizado com sucesso.", emitido.valor(), "1 hora", emitido.expiraEm().toString(), dto);
    }

    @Transactional
    public UsuarioResponseDTO me(Sessao s) {
        Usuario u = usuarios.findById(s.usuarioId()).orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Usuário não encontrado."));
        if (!u.getAtivo()) throw new ApiException(HttpStatus.UNAUTHORIZED, "Usuário inativo.");
        return usuarioService.responderLogado(u);
    }

    @Transactional(noRollbackFor = ApiException.class)
    public void confirmarSenha(Sessao s, String senha) {
        Usuario u = usuarios.findById(s.usuarioId()).orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Usuário não encontrado."));
        if (senha == null || !Senhas.confere(senha, u.getSenha())) {
            registrar(chaveConfirmacao(s), null, false);
            throw new ApiException(HttpStatus.FORBIDDEN, "Senha incorreta.");
        }
    }

    @Transactional(noRollbackFor = ApiException.class)
    public void alterarSenha(Sessao s, AlterarSenhaRequestDTO r) {
        Usuario u = usuarios.findById(s.usuarioId()).orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Usuário não encontrado."));
        if (r.senhaAtual() == null || !Senhas.confere(r.senhaAtual(), u.getSenha())) {
            registrar(chaveConfirmacao(s), null, false);
            throw new ApiException(HttpStatus.FORBIDDEN, "Senha atual incorreta.");
        }
        Senhas.validarForca(r.novaSenha());
        u.setSenha(Senhas.hash(r.novaSenha()));
        u.setSenhaProvisoria(false);
        usuarios.update(u);
        auditor.registrar(s, "ALTERAR_SENHA", "autenticacao", u.getId(), "Senha alterada");
    }

    private void registrar(String login, String ip, boolean sucesso) {
        LoginTentativa t = new LoginTentativa();
        t.setLogin(login.length() > 80 ? login.substring(0, 80) : login);
        t.setIp(ip);
        t.setSucesso(sucesso);
        tentativas.save(t);
    }
}
