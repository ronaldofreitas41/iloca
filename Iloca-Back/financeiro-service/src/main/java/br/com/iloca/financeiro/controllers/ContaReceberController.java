package br.com.iloca.financeiro.controllers;

import br.com.iloca.financeiro.common.contareceber.ContaReceberRequestDTO;
import br.com.iloca.financeiro.common.contareceber.ContaReceberResponseDTO;
import br.com.iloca.financeiro.services.ContaReceberService;
import br.com.iloca.shared.crud.Pagina;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.annotation.*;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;
import br.com.iloca.shared.crud.Mensagem;
import io.micronaut.http.HttpStatus;

@Controller("/contas-receber")
@Tag(name = "ContaReceber")
public class ContaReceberController {

    private final ContaReceberService service;

    public ContaReceberController(ContaReceberService service) {
        this.service = service;
    }

    @Get
    public Pagina<ContaReceberResponseDTO> listar(Authentication auth) {
        return new Pagina<>(service.listar(Sessao.de(auth)), 1);
    }

    @Get("/{id}")
    public ContaReceberResponseDTO buscar(Authentication auth, @PathVariable String id) {
        return service.buscar(Sessao.de(auth), id);
    }

    @Post
    @Status(HttpStatus.CREATED)
    public ContaReceberResponseDTO criar(Authentication auth, @Body ContaReceberRequestDTO body) {
        return service.criar(Sessao.de(auth), body);
    }

    @Put("/{id}")
    public ContaReceberResponseDTO atualizar(Authentication auth, @PathVariable String id, @Body ContaReceberRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Patch("/{id}")
    public ContaReceberResponseDTO editar(Authentication auth, @PathVariable String id, @Body ContaReceberRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Delete("/{id}")
    public Mensagem excluir(Authentication auth, @PathVariable String id) {
        service.excluir(Sessao.de(auth), id);
        return new Mensagem("Registro excluído com sucesso.");
    }
}
