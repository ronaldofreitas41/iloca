package br.com.iloca.alertas.controllers;

import br.com.iloca.alertas.common.pendenciamanual.PendenciaManualRequestDTO;
import br.com.iloca.alertas.common.pendenciamanual.PendenciaManualResponseDTO;
import br.com.iloca.alertas.services.PendenciaManualService;
import br.com.iloca.shared.crud.Pagina;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.annotation.*;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;
import br.com.iloca.shared.crud.Mensagem;
import io.micronaut.http.HttpStatus;

@Controller("/pendencias-manuais")
@Tag(name = "PendenciaManual")
public class PendenciaManualController {

    private final PendenciaManualService service;

    public PendenciaManualController(PendenciaManualService service) {
        this.service = service;
    }

    @Get
    public Pagina<PendenciaManualResponseDTO> listar(Authentication auth) {
        return new Pagina<>(service.listar(Sessao.de(auth)), 1);
    }

    @Get("/{id}")
    public PendenciaManualResponseDTO buscar(Authentication auth, @PathVariable Long id) {
        return service.buscar(Sessao.de(auth), id);
    }

    @Post
    @Status(HttpStatus.CREATED)
    public PendenciaManualResponseDTO criar(Authentication auth, @Body PendenciaManualRequestDTO body) {
        return service.criar(Sessao.de(auth), body);
    }

    @Put("/{id}")
    public PendenciaManualResponseDTO atualizar(Authentication auth, @PathVariable Long id, @Body PendenciaManualRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Patch("/{id}")
    public PendenciaManualResponseDTO editar(Authentication auth, @PathVariable Long id, @Body PendenciaManualRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Delete("/{id}")
    public Mensagem excluir(Authentication auth, @PathVariable Long id) {
        service.excluir(Sessao.de(auth), id);
        return new Mensagem("Registro excluído com sucesso.");
    }
}
