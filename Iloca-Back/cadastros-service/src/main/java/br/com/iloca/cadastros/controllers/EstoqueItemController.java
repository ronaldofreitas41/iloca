package br.com.iloca.cadastros.controllers;

import br.com.iloca.cadastros.common.estoqueitem.EstoqueItemRequestDTO;
import br.com.iloca.cadastros.common.estoqueitem.EstoqueItemResponseDTO;
import br.com.iloca.cadastros.services.EstoqueItemService;
import br.com.iloca.shared.crud.Pagina;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.annotation.*;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;
import br.com.iloca.shared.crud.Mensagem;
import io.micronaut.http.HttpStatus;

@Controller("/estoque")
@Tag(name = "EstoqueItem")
public class EstoqueItemController {

    private final EstoqueItemService service;

    public EstoqueItemController(EstoqueItemService service) {
        this.service = service;
    }

    @Get
    public Pagina<EstoqueItemResponseDTO> listar(Authentication auth) {
        return new Pagina<>(service.listar(Sessao.de(auth)), 1);
    }

    @Get("/{id}")
    public EstoqueItemResponseDTO buscar(Authentication auth, @PathVariable Long id) {
        return service.buscar(Sessao.de(auth), id);
    }

    @Post
    @Status(HttpStatus.CREATED)
    public EstoqueItemResponseDTO criar(Authentication auth, @Body EstoqueItemRequestDTO body) {
        return service.criar(Sessao.de(auth), body);
    }

    @Put("/{id}")
    public EstoqueItemResponseDTO atualizar(Authentication auth, @PathVariable Long id, @Body EstoqueItemRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Patch("/{id}")
    public EstoqueItemResponseDTO editar(Authentication auth, @PathVariable Long id, @Body EstoqueItemRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Delete("/{id}")
    public Mensagem excluir(Authentication auth, @PathVariable Long id) {
        service.excluir(Sessao.de(auth), id);
        return new Mensagem("Registro excluído com sucesso.");
    }
}
