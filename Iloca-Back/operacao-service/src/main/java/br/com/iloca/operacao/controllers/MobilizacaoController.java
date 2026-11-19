package br.com.iloca.operacao.controllers;

import br.com.iloca.operacao.common.mobilizacao.MobilizacaoRequestDTO;
import br.com.iloca.operacao.common.mobilizacao.MobilizacaoResponseDTO;
import br.com.iloca.operacao.services.MobilizacaoService;
import br.com.iloca.shared.crud.Pagina;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.annotation.*;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;
import br.com.iloca.shared.crud.Mensagem;
import io.micronaut.http.HttpStatus;

@Controller("/mobilizacoes")
@Tag(name = "Mobilizacao")
public class MobilizacaoController {

    private final MobilizacaoService service;

    public MobilizacaoController(MobilizacaoService service) {
        this.service = service;
    }

    @Get
    public Pagina<MobilizacaoResponseDTO> listar(Authentication auth) {
        return new Pagina<>(service.listar(Sessao.de(auth)), 1);
    }

    @Get("/{id}")
    public MobilizacaoResponseDTO buscar(Authentication auth, @PathVariable Long id) {
        return service.buscar(Sessao.de(auth), id);
    }

    @Post
    @Status(HttpStatus.CREATED)
    public MobilizacaoResponseDTO criar(Authentication auth, @Body MobilizacaoRequestDTO body) {
        return service.criar(Sessao.de(auth), body);
    }

    @Put("/{id}")
    public MobilizacaoResponseDTO atualizar(Authentication auth, @PathVariable Long id, @Body MobilizacaoRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Patch("/{id}")
    public MobilizacaoResponseDTO editar(Authentication auth, @PathVariable Long id, @Body MobilizacaoRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Delete("/{id}")
    public Mensagem excluir(Authentication auth, @PathVariable Long id) {
        service.excluir(Sessao.de(auth), id);
        return new Mensagem("Registro excluído com sucesso.");
    }
}
