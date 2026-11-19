package br.com.iloca.cadastros.controllers;

import br.com.iloca.cadastros.common.checklist.ChecklistRequestDTO;
import br.com.iloca.cadastros.common.checklist.ChecklistResponseDTO;
import br.com.iloca.cadastros.services.ChecklistService;
import br.com.iloca.shared.crud.Pagina;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.annotation.*;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;
import br.com.iloca.shared.crud.Mensagem;
import io.micronaut.http.HttpStatus;

@Controller("/checklists")
@Tag(name = "Checklist")
public class ChecklistController {

    private final ChecklistService service;

    public ChecklistController(ChecklistService service) {
        this.service = service;
    }

    @Get
    public Pagina<ChecklistResponseDTO> listar(Authentication auth) {
        return new Pagina<>(service.listar(Sessao.de(auth)), 1);
    }

    @Get("/{id}")
    public ChecklistResponseDTO buscar(Authentication auth, @PathVariable String id) {
        return service.buscar(Sessao.de(auth), id);
    }

    @Post
    @Status(HttpStatus.CREATED)
    public ChecklistResponseDTO criar(Authentication auth, @Body ChecklistRequestDTO body) {
        return service.criar(Sessao.de(auth), body);
    }

    @Put("/{id}")
    public ChecklistResponseDTO atualizar(Authentication auth, @PathVariable String id, @Body ChecklistRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Patch("/{id}")
    public ChecklistResponseDTO editar(Authentication auth, @PathVariable String id, @Body ChecklistRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Delete("/{id}")
    public Mensagem excluir(Authentication auth, @PathVariable String id) {
        service.excluir(Sessao.de(auth), id);
        return new Mensagem("Registro excluído com sucesso.");
    }
}
