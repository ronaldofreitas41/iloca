package br.com.iloca.cadastros.controllers;

import br.com.iloca.cadastros.common.checklistitem.ChecklistItemRequestDTO;
import br.com.iloca.cadastros.common.checklistitem.ChecklistItemResponseDTO;
import br.com.iloca.cadastros.services.ChecklistItemService;
import br.com.iloca.shared.crud.Pagina;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.annotation.*;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;
import br.com.iloca.shared.crud.Mensagem;
import io.micronaut.http.HttpStatus;

@Controller("/checklist-itens")
@Tag(name = "ChecklistItem")
public class ChecklistItemController {

    private final ChecklistItemService service;

    public ChecklistItemController(ChecklistItemService service) {
        this.service = service;
    }

    @Get
    public Pagina<ChecklistItemResponseDTO> listar(Authentication auth) {
        return new Pagina<>(service.listar(Sessao.de(auth)), 1);
    }

    @Get("/{id}")
    public ChecklistItemResponseDTO buscar(Authentication auth, @PathVariable String id) {
        return service.buscar(Sessao.de(auth), id);
    }

    @Post
    @Status(HttpStatus.CREATED)
    public ChecklistItemResponseDTO criar(Authentication auth, @Body ChecklistItemRequestDTO body) {
        return service.criar(Sessao.de(auth), body);
    }

    @Put("/{id}")
    public ChecklistItemResponseDTO atualizar(Authentication auth, @PathVariable String id, @Body ChecklistItemRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Patch("/{id}")
    public ChecklistItemResponseDTO editar(Authentication auth, @PathVariable String id, @Body ChecklistItemRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Delete("/{id}")
    public Mensagem excluir(Authentication auth, @PathVariable String id) {
        service.excluir(Sessao.de(auth), id);
        return new Mensagem("Registro excluído com sucesso.");
    }
}
