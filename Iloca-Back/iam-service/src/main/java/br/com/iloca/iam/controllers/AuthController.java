package br.com.iloca.iam.controllers;

import br.com.iloca.iam.auth.AlterarSenhaRequestDTO;
import br.com.iloca.iam.auth.LoginRequestDTO;
import br.com.iloca.iam.auth.LoginResponseDTO;
import br.com.iloca.iam.common.usuario.UsuarioResponseDTO;
import br.com.iloca.iam.services.AuthService;
import br.com.iloca.iam.services.LimiteTentativas;
import br.com.iloca.shared.crud.Mensagem;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.HttpRequest;
import io.micronaut.http.annotation.Body;
import io.micronaut.http.annotation.Controller;
import io.micronaut.http.annotation.Get;
import io.micronaut.http.annotation.Post;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;

@Controller("/auth")
@Tag(name = "Autenticação")
public class AuthController {

    private final AuthService service;

    private final LimiteTentativas limite;

    public AuthController(AuthService service, LimiteTentativas limite) {
        this.service = service;
        this.limite = limite;
    }

    /** Rota pública. */
    @Post("/login")
    public LoginResponseDTO login(@Body LoginRequestDTO body, HttpRequest<?> request) {
        String origem = ipEncaminhado(request);
        String ip = origem != null ? origem
                : request.getRemoteAddress() != null ? request.getRemoteAddress().getAddress().getHostAddress() : null;
        String login = body.login() == null ? "" : body.login().trim();
        // sem X-Forwarded-For o endereço é o do gateway, comum a todos: não serve para limitar por IP
        return limite.executar(login, origem, () -> service.login(body, ip));
    }

    /**
     * Último endereço do X-Forwarded-For: é o acrescentado pelo proxy mais próximo; os anteriores podem ser
     * forjados pelo cliente.
     */
    private static String ipEncaminhado(HttpRequest<?> request) {
        String forwarded = request.getHeaders().get("X-Forwarded-For");
        if (forwarded == null) return null;
        String ultimo = forwarded.substring(forwarded.lastIndexOf(',') + 1).trim();
        return ultimo.isEmpty() ? null : ultimo.substring(0, Math.min(ultimo.length(), 45));
    }

    @Get("/me")
    public UsuarioResponseDTO me(Authentication auth) {
        return service.me(Sessao.de(auth));
    }

    /** O JWT é stateless: o logout é feito descartando o token no cliente. */
    @Post("/logout")
    public Mensagem logout() {
        return new Mensagem("Sessão encerrada.");
    }

    /** Confirma a senha do PRÓPRIO usuário (usado por outros serviços em operações sensíveis). 403 se não confere. */
    @Post("/confirmar-senha")
    public Mensagem confirmarSenha(Authentication auth, @Body LoginRequestDTO body) {
        Sessao s = Sessao.de(auth);
        return limite.executar(AuthService.chaveConfirmacao(s), null, () -> {
            service.confirmarSenha(s, body.senha());
            return new Mensagem("Senha confirmada.");
        });
    }

    @Post("/senha")
    public Mensagem alterarSenha(Authentication auth, @Body AlterarSenhaRequestDTO body) {
        Sessao s = Sessao.de(auth);
        return limite.executar(AuthService.chaveConfirmacao(s), null, () -> {
            service.alterarSenha(s, body);
            return new Mensagem("Senha alterada com sucesso.");
        });
    }
}
