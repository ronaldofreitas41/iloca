package br.com.iloca.cadastros.controllers;

import br.com.iloca.cadastros.common.pneu.PneuRequestDTO;
import br.com.iloca.cadastros.common.pneu.PneuResponseDTO;
import br.com.iloca.cadastros.common.pneupendencia.PneuPendenciaRequestDTO;
import br.com.iloca.cadastros.common.pneupendencia.PneuPendenciaResponseDTO;
import br.com.iloca.cadastros.services.PneuPendenciaService;
import br.com.iloca.shared.crud.Pagina;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.annotation.*;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;
import br.com.iloca.shared.crud.Mensagem;
import io.micronaut.http.HttpStatus;

@Controller("/pneu-pendencias")
@Tag(name = "PneuPendencia")
public class PneuPendenciaController {

    private final PneuPendenciaService service;

    public PneuPendenciaController(PneuPendenciaService service) {
        this.service = service;
    }

    @Get
    public Pagina<PneuPendenciaResponseDTO> listar(Authentication auth) {
        return new Pagina<>(service.listar(Sessao.de(auth)), 1);
    }

    @Get("/{id}")
    public PneuPendenciaResponseDTO buscar(Authentication auth, @PathVariable Long id) {
        return service.buscar(Sessao.de(auth), id);
    }

    @Post
    @Status(HttpStatus.CREATED)
    public PneuPendenciaResponseDTO criar(Authentication auth, @Body PneuPendenciaRequestDTO body) {
        return service.criar(Sessao.de(auth), body);
    }

    @Post("/{id}/entrada")
    @Status(HttpStatus.CREATED)
    public PneuResponseDTO entrada(Authentication auth, @PathVariable Long id, @Body PneuRequestDTO body) {
        return service.entrada(Sessao.de(auth), id, body);
    }

    @Put("/{id}")
    public PneuPendenciaResponseDTO atualizar(Authentication auth, @PathVariable Long id, @Body PneuPendenciaRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Patch("/{id}")
    public PneuPendenciaResponseDTO editar(Authentication auth, @PathVariable Long id, @Body PneuPendenciaRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Delete("/{id}")
    public Mensagem excluir(Authentication auth, @PathVariable Long id) {
        service.excluir(Sessao.de(auth), id);
        return new Mensagem("Registro excluído com sucesso.");
    }
}
