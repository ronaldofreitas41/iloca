package br.com.iloca.cadastros.controllers;

import br.com.iloca.cadastros.common.estoquemovimentacao.EstoqueMovimentacaoRequestDTO;
import br.com.iloca.cadastros.common.estoquemovimentacao.EstoqueMovimentacaoResponseDTO;
import br.com.iloca.cadastros.services.EstoqueMovimentacaoService;
import br.com.iloca.shared.crud.Pagina;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.annotation.*;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;

@Controller("/estoque-movimentacoes")
@Tag(name = "EstoqueMovimentacao")
public class EstoqueMovimentacaoController {

    private final EstoqueMovimentacaoService service;

    public EstoqueMovimentacaoController(EstoqueMovimentacaoService service) {
        this.service = service;
    }

    @Get
    public Pagina<EstoqueMovimentacaoResponseDTO> listar(Authentication auth) {
        return new Pagina<>(service.listar(Sessao.de(auth)), 1);
    }

    @Get("/{id}")
    public EstoqueMovimentacaoResponseDTO buscar(Authentication auth, @PathVariable Long id) {
        return service.buscar(Sessao.de(auth), id);
    }
}
