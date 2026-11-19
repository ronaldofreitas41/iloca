package br.com.iloca.comercial.controllers;

import br.com.iloca.comercial.common.tabelapreco.TabelaPrecoRequestDTO;
import br.com.iloca.comercial.common.tabelapreco.TabelaPrecoResponseDTO;
import br.com.iloca.comercial.services.TabelaPrecoService;
import br.com.iloca.shared.crud.Pagina;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.annotation.*;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;
import br.com.iloca.shared.crud.Mensagem;
import io.micronaut.http.HttpStatus;

@Controller("/tabelas-precos")
@Tag(name = "TabelaPreco")
public class TabelaPrecoController {

    private final TabelaPrecoService service;

    public TabelaPrecoController(TabelaPrecoService service) {
        this.service = service;
    }

    @Get
    public Pagina<TabelaPrecoResponseDTO> listar(Authentication auth) {
        return new Pagina<>(service.listar(Sessao.de(auth)), 1);
    }

    @Get("/{id}")
    public TabelaPrecoResponseDTO buscar(Authentication auth, @PathVariable Long id) {
        return service.buscar(Sessao.de(auth), id);
    }

    @Post
    @Status(HttpStatus.CREATED)
    public TabelaPrecoResponseDTO criar(Authentication auth, @Body TabelaPrecoRequestDTO body) {
        return service.criar(Sessao.de(auth), body);
    }

    @Put("/{id}")
    public TabelaPrecoResponseDTO atualizar(Authentication auth, @PathVariable Long id, @Body TabelaPrecoRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Patch("/{id}")
    public TabelaPrecoResponseDTO editar(Authentication auth, @PathVariable Long id, @Body TabelaPrecoRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Delete("/{id}")
    public Mensagem excluir(Authentication auth, @PathVariable Long id) {
        service.excluir(Sessao.de(auth), id);
        return new Mensagem("Registro excluído com sucesso.");
    }
}
