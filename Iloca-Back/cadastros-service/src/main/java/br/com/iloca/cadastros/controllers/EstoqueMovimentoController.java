package br.com.iloca.cadastros.controllers;

import br.com.iloca.cadastros.common.estoquemovimentacao.EstoqueMovimentacaoResponseDTO;
import br.com.iloca.cadastros.services.EstoqueMovimentoAcoesService;
import br.com.iloca.shared.crud.Ok;
import br.com.iloca.shared.crud.Pagina;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.HttpStatus;
import io.micronaut.http.annotation.Body;
import io.micronaut.http.annotation.Controller;
import io.micronaut.http.annotation.Get;
import io.micronaut.http.annotation.Post;
import io.micronaut.http.annotation.QueryValue;
import io.micronaut.http.annotation.Status;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;

/** Movimentações do almoxarifado usadas pela tela de Estoque (rota estática tem prioridade sobre /estoque/{id}). */
@Controller("/estoque/movimentacoes")
@Tag(name = "EstoqueItem")
public class EstoqueMovimentoController {

    private final EstoqueMovimentoAcoesService service;

    public EstoqueMovimentoController(EstoqueMovimentoAcoesService service) {
        this.service = service;
    }

    /** ?codigo=ABC&limite=8&tipo=entrada (tipo=entrada devolve só as compras). */
    @Get
    public Pagina<EstoqueMovimentacaoResponseDTO> listar(Authentication auth, @QueryValue String codigo,
                                                         @QueryValue(defaultValue = "8") int limite, @QueryValue(defaultValue = "") String tipo) {
        return new Pagina<>(service.historico(Sessao.de(auth), codigo, "entrada".equals(tipo), limite), 1);
    }

    @Post
    @Status(HttpStatus.CREATED)
    public Ok registrar(Authentication auth, @Body EstoqueMovimentoAcoesService.Movimento body) {
        service.registrar(Sessao.de(auth), body);
        return Ok.sim();
    }
}
