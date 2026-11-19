package br.com.iloca.cadastros.controllers;

import br.com.iloca.cadastros.common.funcionario.FuncionarioRequestDTO;
import br.com.iloca.cadastros.common.funcionario.FuncionarioResponseDTO;
import br.com.iloca.cadastros.services.FuncionarioService;
import br.com.iloca.shared.crud.Pagina;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.annotation.*;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;
import br.com.iloca.shared.crud.Mensagem;
import io.micronaut.http.HttpStatus;

@Controller("/funcionarios")
@Tag(name = "Funcionario")
public class FuncionarioController {

    private final FuncionarioService service;

    public FuncionarioController(FuncionarioService service) {
        this.service = service;
    }

    @Get
    public Pagina<FuncionarioResponseDTO> listar(Authentication auth) {
        return new Pagina<>(service.listar(Sessao.de(auth)), 1);
    }

    @Get("/{id}")
    public FuncionarioResponseDTO buscar(Authentication auth, @PathVariable Long id) {
        return service.buscar(Sessao.de(auth), id);
    }

    @Post
    @Status(HttpStatus.CREATED)
    public FuncionarioResponseDTO criar(Authentication auth, @Body FuncionarioRequestDTO body) {
        return service.criar(Sessao.de(auth), body);
    }

    @Put("/{id}")
    public FuncionarioResponseDTO atualizar(Authentication auth, @PathVariable Long id, @Body FuncionarioRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Patch("/{id}")
    public FuncionarioResponseDTO editar(Authentication auth, @PathVariable Long id, @Body FuncionarioRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Delete("/{id}")
    public Mensagem excluir(Authentication auth, @PathVariable Long id) {
        service.excluir(Sessao.de(auth), id);
        return new Mensagem("Registro excluído com sucesso.");
    }
}
