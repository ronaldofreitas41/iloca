package br.com.iloca.cadastros.controllers;

import br.com.iloca.cadastros.common.pneu.PneuRequestDTO;
import br.com.iloca.cadastros.common.pneu.PneuResponseDTO;
import br.com.iloca.cadastros.services.PneuService;
import br.com.iloca.shared.crud.Pagina;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.annotation.*;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;
import br.com.iloca.shared.crud.Mensagem;
import io.micronaut.http.HttpStatus;

@Controller("/pneus")
@Tag(name = "Pneu")
public class PneuController {

    private final PneuService service;

    public PneuController(PneuService service) {
        this.service = service;
    }

    @Get
    public Pagina<PneuResponseDTO> listar(Authentication auth) {
        return new Pagina<>(service.listar(Sessao.de(auth)), 1);
    }

    @Get("/{id}")
    public PneuResponseDTO buscar(Authentication auth, @PathVariable String id) {
        return service.buscar(Sessao.de(auth), id);
    }

    @Post
    @Status(HttpStatus.CREATED)
    public PneuResponseDTO criar(Authentication auth, @Body PneuRequestDTO body) {
        return service.criar(Sessao.de(auth), body);
    }

    @Put("/{id}")
    public PneuResponseDTO atualizar(Authentication auth, @PathVariable String id, @Body PneuRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Patch("/{id}")
    public PneuResponseDTO editar(Authentication auth, @PathVariable String id, @Body PneuRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Delete("/{id}")
    public Mensagem excluir(Authentication auth, @PathVariable String id) {
        service.excluir(Sessao.de(auth), id);
        return new Mensagem("Registro excluído com sucesso.");
    }
}
