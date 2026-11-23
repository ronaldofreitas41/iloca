package br.com.iloca.alertas.controllers;

import br.com.iloca.alertas.common.pendencia.PendenciaAcaoRequestDTO;
import br.com.iloca.alertas.common.pendencia.PendenciasDTO;
import br.com.iloca.alertas.services.PendenciaService;
import br.com.iloca.shared.crud.Ok;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.annotation.Body;
import io.micronaut.http.annotation.Controller;
import io.micronaut.http.annotation.Get;
import io.micronaut.http.annotation.Header;
import io.micronaut.http.annotation.Post;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;

@Controller("/pendencias")
@Tag(name = "Gestão à vista")
public class PendenciaController {

    private final PendenciaService service;

    public PendenciaController(PendenciaService service) {
        this.service = service;
    }

    /** Painel Gestão à vista (manuais, contratos, documentos da frota, seguros, revisões, pneus e romaneios). */
    @Get
    public PendenciasDTO consultar(Authentication auth, @Header("Authorization") String authorization) {
        return service.consultar(Sessao.de(auth), authorization);
    }

    /** Ações sobre as pendências manuais. */
    @Post
    public Ok acao(Authentication auth, @Header("Authorization") String authorization, @Body PendenciaAcaoRequestDTO body) {
        return service.executar(Sessao.de(auth), authorization, body);
    }
}
