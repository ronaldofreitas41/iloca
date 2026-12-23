package br.com.iloca.iam.controllers;

import br.com.iloca.iam.auth.PermissoesCatalogo;
import br.com.iloca.iam.common.perfil.PerfilRequestDTO;
import br.com.iloca.iam.common.perfil.PerfilResponseDTO;
import br.com.iloca.iam.services.PerfilService;
import br.com.iloca.shared.crud.Mensagem;
import br.com.iloca.shared.crud.Pagina;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.HttpStatus;
import io.micronaut.http.annotation.*;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;

import java.util.List;

@Controller("/perfis")
@Tag(name = "Perfis e permissões")
public class PerfilController {

    private final PerfilService service;

    public PerfilController(PerfilService service) {
        this.service = service;
    }

    /** Chaves de permissão que o ADMIN pode conceder: só as que cabem no plano da empresa. */
    @Get("/catalogo")
    public List<String> catalogo(Authentication auth) {
        Sessao s = Sessao.de(auth);
        if (!s.admin()) throw new br.com.iloca.shared.error.ApiException(HttpStatus.FORBIDDEN, "Somente o administrador da empresa.");
        return PermissoesCatalogo.todas().stream().filter(s::planoPermite).toList();
    }

    @Get
    public Pagina<PerfilResponseDTO> listar(Authentication auth) {
        return new Pagina<>(service.listar(Sessao.de(auth)), 1);
    }

    @Get("/{id}")
    public PerfilResponseDTO buscar(Authentication auth, @PathVariable Long id) {
        return service.buscar(Sessao.de(auth), id);
    }

    @Post
    @Status(HttpStatus.CREATED)
    public PerfilResponseDTO criar(Authentication auth, @Body PerfilRequestDTO body) {
        return service.criar(Sessao.de(auth), body);
    }

    @Put("/{id}")
    public PerfilResponseDTO atualizar(Authentication auth, @PathVariable Long id, @Body PerfilRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Delete("/{id}")
    public Mensagem excluir(Authentication auth, @PathVariable Long id) {
        service.excluir(Sessao.de(auth), id);
        return new Mensagem("Registro excluído com sucesso.");
    }
}
