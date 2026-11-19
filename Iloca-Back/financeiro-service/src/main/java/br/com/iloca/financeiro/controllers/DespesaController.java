package br.com.iloca.financeiro.controllers;

import br.com.iloca.financeiro.common.despesa.DespesaRequestDTO;
import br.com.iloca.financeiro.common.despesa.DespesaResponseDTO;
import br.com.iloca.financeiro.services.DespesaService;
import br.com.iloca.shared.crud.Pagina;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.annotation.*;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;
import br.com.iloca.shared.crud.Mensagem;
import io.micronaut.http.HttpStatus;

@Controller("/despesas")
@Tag(name = "Despesa")
public class DespesaController {

    private final DespesaService service;

    public DespesaController(DespesaService service) {
        this.service = service;
    }

    @Get
    public Pagina<DespesaResponseDTO> listar(Authentication auth) {
        return new Pagina<>(service.listar(Sessao.de(auth)), 1);
    }

    @Get("/{id}")
    public DespesaResponseDTO buscar(Authentication auth, @PathVariable Long id) {
        return service.buscar(Sessao.de(auth), id);
    }

    @Post
    @Status(HttpStatus.CREATED)
    public DespesaResponseDTO criar(Authentication auth, @Body DespesaRequestDTO body) {
        return service.criar(Sessao.de(auth), body);
    }

    @Put("/{id}")
    public DespesaResponseDTO atualizar(Authentication auth, @PathVariable Long id, @Body DespesaRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Patch("/{id}")
    public DespesaResponseDTO editar(Authentication auth, @PathVariable Long id, @Body DespesaRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Delete("/{id}")
    public Mensagem excluir(Authentication auth, @PathVariable Long id) {
        service.excluir(Sessao.de(auth), id);
        return new Mensagem("Registro excluído com sucesso.");
    }
}
