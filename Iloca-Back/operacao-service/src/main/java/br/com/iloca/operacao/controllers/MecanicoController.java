package br.com.iloca.operacao.controllers;

import br.com.iloca.operacao.common.mecanico.PerguntaRequestDTO;
import br.com.iloca.operacao.common.mecanico.RespostaMecanicoDTO;
import br.com.iloca.operacao.services.MecanicoService;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.annotation.Body;
import io.micronaut.http.annotation.Controller;
import io.micronaut.http.annotation.Get;
import io.micronaut.http.annotation.Header;
import io.micronaut.http.annotation.Post;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;

@Controller("/mecanico")
@Tag(name = "O Mecânico (IA)")
public class MecanicoController {

    private final MecanicoService service;

    public MecanicoController(MecanicoService service) {
        this.service = service;
    }

    @Get
    public RespostaMecanicoDTO.Situacao situacao(Authentication auth) {
        return service.situacao(Sessao.de(auth));
    }

    @Post("/perguntar")
    public RespostaMecanicoDTO perguntar(Authentication auth, @Header("Authorization") String authorization, @Body PerguntaRequestDTO body) {
        return service.perguntar(Sessao.de(auth), authorization, body);
    }
}
