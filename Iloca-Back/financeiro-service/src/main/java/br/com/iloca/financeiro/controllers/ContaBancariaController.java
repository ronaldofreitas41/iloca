package br.com.iloca.financeiro.controllers;

import br.com.iloca.financeiro.common.contabancaria.ContaBancariaRequestDTO;
import br.com.iloca.financeiro.common.contabancaria.ContaBancariaResponseDTO;
import br.com.iloca.financeiro.services.ContaBancariaService;
import br.com.iloca.shared.crud.Pagina;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.annotation.*;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;
import br.com.iloca.shared.crud.Mensagem;
import io.micronaut.http.HttpStatus;

@Controller("/contas-bancarias")
@Tag(name = "ContaBancaria")
public class ContaBancariaController {

    private final ContaBancariaService service;

    public ContaBancariaController(ContaBancariaService service) {
        this.service = service;
    }

    @Get
    public Pagina<ContaBancariaResponseDTO> listar(Authentication auth) {
        return new Pagina<>(service.listar(Sessao.de(auth)), 1);
    }

    @Get("/{id}")
    public ContaBancariaResponseDTO buscar(Authentication auth, @PathVariable Long id) {
        return service.buscar(Sessao.de(auth), id);
    }

    @Post
    @Status(HttpStatus.CREATED)
    public ContaBancariaResponseDTO criar(Authentication auth, @Body ContaBancariaRequestDTO body) {
        return service.criar(Sessao.de(auth), body);
    }

    @Put("/{id}")
    public ContaBancariaResponseDTO atualizar(Authentication auth, @PathVariable Long id, @Body ContaBancariaRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Patch("/{id}")
    public ContaBancariaResponseDTO editar(Authentication auth, @PathVariable Long id, @Body ContaBancariaRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Delete("/{id}")
    public Mensagem excluir(Authentication auth, @PathVariable Long id) {
        service.excluir(Sessao.de(auth), id);
        return new Mensagem("Registro excluído com sucesso.");
    }
}
