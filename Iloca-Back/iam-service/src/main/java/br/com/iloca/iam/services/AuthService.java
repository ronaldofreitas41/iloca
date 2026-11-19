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

    private static final int MAX_FALHAS = 5;
    private static final int JANELA_MINUTOS = 15;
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

    @Transactional
    public LoginResponseDTO login(LoginRequestDTO r, String ip) {
        String login = r.login() == null ? "" : r.login().trim();
        if (login.isEmpty() || r.senha() == null || r.senha().isEmpty()) {
            throw ApiException.invalido("Login e senha são obrigatórios.");
        }
        long falhas = tentativas.countByLoginAndSucessoAndCriadoEmGreaterThan(login, false, LocalDateTime.now().minusMinutes(JANELA_MINUTOS));
        if (falhas >= MAX_FALHAS) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "Muitas tentativas. Tente novamente em alguns minutos.");
        }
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
        UsuarioResponseDTO dto = usuarioService.responder(u);
        TokenService.Emitido emitido = tokens.emitir(u, dto.permissoes());
        auditor.registrar(new Sessao(u.getId(), u.getEmpresaId(), u.getPerfil(), u.getNome(), java.util.Set.of()), "LOGIN", "autenticacao", u.getId(), "Login realizado: " + login);
        return new LoginResponseDTO(true, "Login realizado com sucesso.", emitido.valor(), "até 00:00", emitido.expiraEm().toString(), dto);
    }

    @Transactional
    public UsuarioResponseDTO me(Sessao s) {
        Usuario u = usuarios.findById(s.usuarioId()).orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Usuário não encontrado."));
        if (!u.getAtivo()) throw new ApiException(HttpStatus.UNAUTHORIZED, "Usuário inativo.");
        return usuarioService.responder(u);
    }

    @Transactional
    public void confirmarSenha(Sessao s, String senha) {
        Usuario u = usuarios.findById(s.usuarioId()).orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Usuário não encontrado."));
        if (!Senhas.confere(senha, u.getSenha())) throw new ApiException(HttpStatus.FORBIDDEN, "Senha incorreta.");
    }

    @Transactional
    public void alterarSenha(Sessao s, AlterarSenhaRequestDTO r) {
        Usuario u = usuarios.findById(s.usuarioId()).orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Usuário não encontrado."));
        if (!Senhas.confere(r.senhaAtual(), u.getSenha())) throw new ApiException(HttpStatus.FORBIDDEN, "Senha atual incorreta.");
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
