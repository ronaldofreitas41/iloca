package br.com.iloca.operacao.controllers;

import br.com.iloca.operacao.common.medicao.MedicaoAcaoRequestDTO;
import br.com.iloca.operacao.services.MedicaoAcoesService;
import br.com.iloca.shared.crud.Ok;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.annotation.*;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;

@Controller("/medicoes")
@Tag(name = "Medição - ações")
public class MedicaoAcoesController {

    private final MedicaoAcoesService service;

    public MedicaoAcoesController(MedicaoAcoesService service) {
        this.service = service;
    }

    @Post("/{id}/acao")
    public Ok acao(Authentication auth, @Header("Authorization") String authorization, @PathVariable Long id, @Body MedicaoAcaoRequestDTO body) {
        Sessao s = Sessao.de(auth);
        String acao = body.acao() == null ? "" : body.acao().trim().toLowerCase();
        switch (acao) {
            case "aprovar" -> service.aprovar(s, id, body);
            case "retornar" -> service.retornar(s, authorization, id, body);
            default -> throw ApiException.invalido("Ação inválida.");
        }
        return Ok.sim();
    }
}
