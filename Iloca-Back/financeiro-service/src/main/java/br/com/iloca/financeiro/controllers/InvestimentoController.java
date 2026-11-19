package br.com.iloca.financeiro.controllers;

import br.com.iloca.financeiro.common.investimento.InvestimentoRequestDTO;
import br.com.iloca.financeiro.common.investimento.InvestimentoResponseDTO;
import br.com.iloca.financeiro.services.InvestimentoService;
import br.com.iloca.shared.crud.Pagina;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.annotation.*;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;
import br.com.iloca.shared.crud.Mensagem;
import io.micronaut.http.HttpStatus;

@Controller("/investimentos")
@Tag(name = "Investimento")
public class InvestimentoController {

    private final InvestimentoService service;

    public InvestimentoController(InvestimentoService service) {
        this.service = service;
    }

    @Get
    public Pagina<InvestimentoResponseDTO> listar(Authentication auth) {
        return new Pagina<>(service.listar(Sessao.de(auth)), 1);
    }

    @Get("/{id}")
    public InvestimentoResponseDTO buscar(Authentication auth, @PathVariable Long id) {
        return service.buscar(Sessao.de(auth), id);
    }

    @Post
    @Status(HttpStatus.CREATED)
    public InvestimentoResponseDTO criar(Authentication auth, @Body InvestimentoRequestDTO body) {
        return service.criar(Sessao.de(auth), body);
    }

    @Put("/{id}")
    public InvestimentoResponseDTO atualizar(Authentication auth, @PathVariable Long id, @Body InvestimentoRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Patch("/{id}")
    public InvestimentoResponseDTO editar(Authentication auth, @PathVariable Long id, @Body InvestimentoRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Delete("/{id}")
    public Mensagem excluir(Authentication auth, @PathVariable Long id) {
        service.excluir(Sessao.de(auth), id);
        return new Mensagem("Registro excluído com sucesso.");
    }
}
