package br.com.iloca.alertas.controllers;

import br.com.iloca.alertas.common.pendenciamanual.PendenciaManualRequestDTO;
import br.com.iloca.alertas.common.pendenciamanual.PendenciaManualResponseDTO;
import br.com.iloca.alertas.services.PendenciaManualService;
import br.com.iloca.shared.crud.Pagina;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.security.BlocosPendencias;
import br.com.iloca.shared.error.ApiException;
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

    private static Sessao sessao(Authentication auth) {
        Sessao s = Sessao.de(auth);
        if (!BlocosPendencias.liberado(s, "manuais")) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Seu usuário não tem as pendências cadastradas liberadas.");
        }
        return s;
    }

    @Get
    public Pagina<PendenciaManualResponseDTO> listar(Authentication auth) {
        return new Pagina<>(service.listar(sessao(auth)), 1);
    }

    @Get("/{id}")
    public PendenciaManualResponseDTO buscar(Authentication auth, @PathVariable Long id) {
        return service.buscar(sessao(auth), id);
    }

    @Post
    @Status(HttpStatus.CREATED)
    public PendenciaManualResponseDTO criar(Authentication auth, @Body PendenciaManualRequestDTO body) {
        return service.criar(sessao(auth), body);
    }

    @Put("/{id}")
    public PendenciaManualResponseDTO atualizar(Authentication auth, @PathVariable Long id, @Body PendenciaManualRequestDTO body) {
        return service.atualizar(sessao(auth), id, body);
    }

    @Patch("/{id}")
    public PendenciaManualResponseDTO editar(Authentication auth, @PathVariable Long id, @Body PendenciaManualRequestDTO body) {
        return service.atualizar(sessao(auth), id, body);
    }

    @Delete("/{id}")
    public Mensagem excluir(Authentication auth, @PathVariable Long id) {
        service.excluir(sessao(auth), id);
        return new Mensagem("Registro excluído com sucesso.");
    }
}
