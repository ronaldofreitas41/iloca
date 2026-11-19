package br.com.iloca.financeiro.controllers;

import br.com.iloca.financeiro.common.prejuizo.PrejuizoRequestDTO;
import br.com.iloca.financeiro.common.prejuizo.PrejuizoResponseDTO;
import br.com.iloca.financeiro.services.PrejuizoService;
import br.com.iloca.shared.crud.Pagina;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.annotation.*;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;
import br.com.iloca.shared.crud.Mensagem;
import io.micronaut.http.HttpStatus;

@Controller("/prejuizos")
@Tag(name = "Prejuizo")
public class PrejuizoController {

    private final PrejuizoService service;

    public PrejuizoController(PrejuizoService service) {
        this.service = service;
    }

    @Get
    public Pagina<PrejuizoResponseDTO> listar(Authentication auth) {
        return new Pagina<>(service.listar(Sessao.de(auth)), 1);
    }

    @Get("/{id}")
    public PrejuizoResponseDTO buscar(Authentication auth, @PathVariable Long id) {
        return service.buscar(Sessao.de(auth), id);
    }

    @Post
    @Status(HttpStatus.CREATED)
    public PrejuizoResponseDTO criar(Authentication auth, @Body PrejuizoRequestDTO body) {
        return service.criar(Sessao.de(auth), body);
    }

    @Put("/{id}")
    public PrejuizoResponseDTO atualizar(Authentication auth, @PathVariable Long id, @Body PrejuizoRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Patch("/{id}")
    public PrejuizoResponseDTO editar(Authentication auth, @PathVariable Long id, @Body PrejuizoRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Delete("/{id}")
    public Mensagem excluir(Authentication auth, @PathVariable Long id) {
        service.excluir(Sessao.de(auth), id);
        return new Mensagem("Registro excluído com sucesso.");
    }
}
