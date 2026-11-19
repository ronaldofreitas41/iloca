package br.com.iloca.iam.controllers;

import br.com.iloca.iam.auth.AlterarSenhaRequestDTO;
import br.com.iloca.iam.auth.LoginRequestDTO;
import br.com.iloca.iam.auth.LoginResponseDTO;
import br.com.iloca.iam.common.usuario.UsuarioResponseDTO;
import br.com.iloca.iam.services.AuthService;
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

    public AuthController(AuthService service) {
        this.service = service;
    }

    /** Rota pública. */
    @Post("/login")
    public LoginResponseDTO login(@Body LoginRequestDTO body, HttpRequest<?> request) {
        String forwarded = request.getHeaders().get("X-Forwarded-For");
        String ip = forwarded != null ? forwarded.split(",")[0].trim()
                : request.getRemoteAddress() != null ? request.getRemoteAddress().getAddress().getHostAddress() : null;
        return service.login(body, ip);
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
        service.confirmarSenha(Sessao.de(auth), body.senha());
        return new Mensagem("Senha confirmada.");
    }

    @Post("/senha")
    public Mensagem alterarSenha(Authentication auth, @Body AlterarSenhaRequestDTO body) {
        service.alterarSenha(Sessao.de(auth), body);
        return new Mensagem("Senha alterada com sucesso.");
    }
}
