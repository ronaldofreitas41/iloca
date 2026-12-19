package br.com.iloca.operacao.controllers;

import br.com.iloca.operacao.common.plano.PlanoExecucao;
import br.com.iloca.operacao.common.plano.PlanoItemRequestDTO;
import br.com.iloca.operacao.common.plano.PlanoItemResponseDTO;
import br.com.iloca.operacao.services.PlanoManutencaoService;
import br.com.iloca.shared.crud.Mensagem;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.core.annotation.Nullable;
import io.micronaut.http.HttpStatus;
import io.micronaut.http.annotation.*;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;

import java.util.List;

@Controller("/plano-manutencao")
@Tag(name = "PlanoManutencao")
public class PlanoManutencaoController {

    private final PlanoManutencaoService service;

    public PlanoManutencaoController(PlanoManutencaoService service) {
        this.service = service;
    }

    @Get
    public List<PlanoItemResponseDTO> listar(Authentication auth, @Nullable @QueryValue Long equipamentoId) {
        return service.doVeiculo(Sessao.de(auth), equipamentoId);
    }

    @Get("/historico")
    public List<PlanoExecucao.Resposta> historico(Authentication auth, @QueryValue Long equipamentoId) {
        return service.historico(Sessao.de(auth), equipamentoId);
    }

    @Post
    @Status(HttpStatus.CREATED)
    public PlanoItemResponseDTO criar(Authentication auth, @Body PlanoItemRequestDTO body) {
        return service.criar(Sessao.de(auth), body);
    }

    @Put("/{id}")
    public PlanoItemResponseDTO atualizar(Authentication auth, @PathVariable Long id, @Body PlanoItemRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Post("/{id}/adiar")
    public PlanoItemResponseDTO adiar(Authentication auth, @PathVariable Long id, @Body br.com.iloca.operacao.common.plano.AdiarPlanoRequestDTO body) {
        return service.adiar(Sessao.de(auth), id, body.dias());
    }

    @Delete("/{id}")
    public Mensagem excluir(Authentication auth, @PathVariable Long id) {
        service.excluir(Sessao.de(auth), id);
        return new Mensagem("Item excluído do plano.");
    }
}
