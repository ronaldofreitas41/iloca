package br.com.iloca.operacao.controllers;

import br.com.iloca.operacao.common.vendaitem.VendaItemRequestDTO;
import br.com.iloca.operacao.common.vendaitem.VendaItemResponseDTO;
import br.com.iloca.operacao.services.VendaItemService;
import br.com.iloca.shared.crud.Pagina;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.annotation.*;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;
import br.com.iloca.shared.crud.Mensagem;
import io.micronaut.http.HttpStatus;

@Controller("/venda-itens")
@Tag(name = "VendaItem")
public class VendaItemController {

    private final VendaItemService service;

    public VendaItemController(VendaItemService service) {
        this.service = service;
    }

    @Get
    public Pagina<VendaItemResponseDTO> listar(Authentication auth) {
        return new Pagina<>(service.listar(Sessao.de(auth)), 1);
    }

    @Get("/{id}")
    public VendaItemResponseDTO buscar(Authentication auth, @PathVariable String id) {
        return service.buscar(Sessao.de(auth), id);
    }

    @Post
    @Status(HttpStatus.CREATED)
    public VendaItemResponseDTO criar(Authentication auth, @Body VendaItemRequestDTO body) {
        return service.criar(Sessao.de(auth), body);
    }

    @Put("/{id}")
    public VendaItemResponseDTO atualizar(Authentication auth, @PathVariable String id, @Body VendaItemRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Patch("/{id}")
    public VendaItemResponseDTO editar(Authentication auth, @PathVariable String id, @Body VendaItemRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Delete("/{id}")
    public Mensagem excluir(Authentication auth, @PathVariable String id) {
        service.excluir(Sessao.de(auth), id);
        return new Mensagem("Registro excluído com sucesso.");
    }
}
