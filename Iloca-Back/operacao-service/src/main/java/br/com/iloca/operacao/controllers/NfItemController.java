package br.com.iloca.operacao.controllers;

import br.com.iloca.operacao.common.nfitem.NfItemRequestDTO;
import br.com.iloca.operacao.common.nfitem.NfItemResponseDTO;
import br.com.iloca.operacao.services.NfItemService;
import br.com.iloca.shared.crud.Pagina;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.annotation.*;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;
import br.com.iloca.shared.crud.Mensagem;
import io.micronaut.http.HttpStatus;

@Controller("/nf-itens")
@Tag(name = "NfItem")
public class NfItemController {

    private final NfItemService service;

    public NfItemController(NfItemService service) {
        this.service = service;
    }

    @Get
    public Pagina<NfItemResponseDTO> listar(Authentication auth) {
        return new Pagina<>(service.listar(Sessao.de(auth)), 1);
    }

    @Get("/{id}")
    public NfItemResponseDTO buscar(Authentication auth, @PathVariable String id) {
        return service.buscar(Sessao.de(auth), id);
    }

    @Post
    @Status(HttpStatus.CREATED)
    public NfItemResponseDTO criar(Authentication auth, @Body NfItemRequestDTO body) {
        return service.criar(Sessao.de(auth), body);
    }

    @Put("/{id}")
    public NfItemResponseDTO atualizar(Authentication auth, @PathVariable String id, @Body NfItemRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Patch("/{id}")
    public NfItemResponseDTO editar(Authentication auth, @PathVariable String id, @Body NfItemRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Delete("/{id}")
    public Mensagem excluir(Authentication auth, @PathVariable String id) {
        service.excluir(Sessao.de(auth), id);
        return new Mensagem("Registro excluído com sucesso.");
    }
}
