package br.com.iloca.operacao.controllers;

import br.com.iloca.operacao.common.revisao.RevisaoRequestDTO;
import br.com.iloca.operacao.common.revisao.RevisaoResponseDTO;
import br.com.iloca.operacao.services.RevisaoService;
import br.com.iloca.shared.crud.Pagina;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.annotation.*;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;
import br.com.iloca.shared.crud.Mensagem;
import io.micronaut.http.HttpStatus;

@Controller("/revisoes")
@Tag(name = "Revisao")
public class RevisaoController {

    private final RevisaoService service;

    public RevisaoController(RevisaoService service) {
        this.service = service;
    }

    @Get
    public Pagina<RevisaoResponseDTO> listar(Authentication auth) {
        return new Pagina<>(service.listar(Sessao.de(auth)), 1);
    }

    @Get("/{id}")
    public RevisaoResponseDTO buscar(Authentication auth, @PathVariable Long id) {
        return service.buscar(Sessao.de(auth), id);
    }

    @Post
    @Status(HttpStatus.CREATED)
    public RevisaoResponseDTO criar(Authentication auth, @Body RevisaoRequestDTO body) {
        return service.criar(Sessao.de(auth), body);
    }

    @Put("/{id}")
    public RevisaoResponseDTO atualizar(Authentication auth, @PathVariable Long id, @Body RevisaoRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Patch("/{id}")
    public RevisaoResponseDTO editar(Authentication auth, @PathVariable Long id, @Body RevisaoRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Delete("/{id}")
    public Mensagem excluir(Authentication auth, @PathVariable Long id) {
        service.excluir(Sessao.de(auth), id);
        return new Mensagem("Registro excluído com sucesso.");
    }
}
