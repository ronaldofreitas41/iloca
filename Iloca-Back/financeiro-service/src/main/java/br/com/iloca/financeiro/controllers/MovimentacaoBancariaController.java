package br.com.iloca.financeiro.controllers;

import br.com.iloca.financeiro.common.movimentacaobancaria.MovimentacaoBancariaRequestDTO;
import br.com.iloca.financeiro.common.movimentacaobancaria.MovimentacaoBancariaResponseDTO;
import br.com.iloca.financeiro.services.MovimentacaoBancariaService;
import br.com.iloca.shared.crud.Pagina;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.annotation.*;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;

@Controller("/movimentacoes-bancarias")
@Tag(name = "MovimentacaoBancaria")
public class MovimentacaoBancariaController {

    private final MovimentacaoBancariaService service;

    public MovimentacaoBancariaController(MovimentacaoBancariaService service) {
        this.service = service;
    }

    @Get
    public Pagina<MovimentacaoBancariaResponseDTO> listar(Authentication auth) {
        return new Pagina<>(service.listar(Sessao.de(auth)), 1);
    }

    @Get("/{id}")
    public MovimentacaoBancariaResponseDTO buscar(Authentication auth, @PathVariable Long id) {
        return service.buscar(Sessao.de(auth), id);
    }
}
