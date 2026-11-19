package br.com.iloca.operacao.controllers;

import br.com.iloca.operacao.common.manutencao.ManutencaoRequestDTO;
import br.com.iloca.operacao.common.manutencao.ManutencaoResponseDTO;
import br.com.iloca.operacao.services.ManutencaoService;
import br.com.iloca.shared.crud.Pagina;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.annotation.*;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;
import br.com.iloca.shared.crud.Mensagem;
import io.micronaut.http.HttpStatus;

@Controller("/manutencoes")
@Tag(name = "Manutencao")
public class ManutencaoController {

    private final ManutencaoService service;

    public ManutencaoController(ManutencaoService service) {
        this.service = service;
    }

    @Get
    public Pagina<ManutencaoResponseDTO> listar(Authentication auth) {
        return new Pagina<>(service.listar(Sessao.de(auth)), 1);
    }

    @Get("/{id}")
    public ManutencaoResponseDTO buscar(Authentication auth, @PathVariable String id) {
        return service.buscar(Sessao.de(auth), id);
    }

    @Post
    @Status(HttpStatus.CREATED)
    public ManutencaoResponseDTO criar(Authentication auth, @Body ManutencaoRequestDTO body) {
        return service.criar(Sessao.de(auth), body);
    }

    @Put("/{id}")
    public ManutencaoResponseDTO atualizar(Authentication auth, @PathVariable String id, @Body ManutencaoRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Patch("/{id}")
    public ManutencaoResponseDTO editar(Authentication auth, @PathVariable String id, @Body ManutencaoRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Delete("/{id}")
    public Mensagem excluir(Authentication auth, @PathVariable String id) {
        service.excluir(Sessao.de(auth), id);
        return new Mensagem("Registro excluído com sucesso.");
    }
}
