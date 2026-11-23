package br.com.iloca.cadastros.controllers;

import br.com.iloca.cadastros.common.listacompra.ListaCompraRequestDTO;
import br.com.iloca.cadastros.common.listacompra.ListaCompraResponseDTO;
import br.com.iloca.cadastros.services.ListaCompraService;
import br.com.iloca.shared.crud.Mensagem;
import br.com.iloca.shared.crud.Pagina;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.HttpStatus;
import io.micronaut.http.annotation.*;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;

@Controller("/lista-compras")
@Tag(name = "ListaCompra")
public class ListaCompraController {

    private final ListaCompraService service;

    public ListaCompraController(ListaCompraService service) {
        this.service = service;
    }

    @Get
    public Pagina<ListaCompraResponseDTO> listar(Authentication auth) {
        return new Pagina<>(service.listar(Sessao.de(auth)), 1);
    }

    @Get("/{id}")
    public ListaCompraResponseDTO buscar(Authentication auth, @PathVariable Long id) {
        return service.buscar(Sessao.de(auth), id);
    }

    @Post
    @Status(HttpStatus.CREATED)
    public ListaCompraResponseDTO criar(Authentication auth, @Body ListaCompraRequestDTO body) {
        return service.criar(Sessao.de(auth), body);
    }

    @Put("/{id}")
    public ListaCompraResponseDTO atualizar(Authentication auth, @PathVariable Long id, @Body ListaCompraRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    /** Botão "Compra realizada". */
    @Post("/{id}/comprada")
    public ListaCompraResponseDTO comprada(Authentication auth, @PathVariable Long id) {
        return service.marcarComprada(Sessao.de(auth), id, false);
    }

    @Post("/{id}/reabrir")
    public ListaCompraResponseDTO reabrir(Authentication auth, @PathVariable Long id) {
        return service.marcarComprada(Sessao.de(auth), id, true);
    }

    @Delete("/{id}")
    public Mensagem excluir(Authentication auth, @PathVariable Long id) {
        service.excluir(Sessao.de(auth), id);
        return new Mensagem("Registro excluído com sucesso.");
    }
}
