package br.com.iloca.cadastros.controllers;

import br.com.iloca.cadastros.common.pneuhistorico.PneuHistoricoRequestDTO;
import br.com.iloca.cadastros.common.pneuhistorico.PneuHistoricoResponseDTO;
import br.com.iloca.cadastros.services.PneuHistoricoService;
import br.com.iloca.shared.crud.Pagina;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.annotation.*;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;

@Controller("/pneus-historico")
@Tag(name = "PneuHistorico")
public class PneuHistoricoController {

    private final PneuHistoricoService service;

    public PneuHistoricoController(PneuHistoricoService service) {
        this.service = service;
    }

    @Get
    public Pagina<PneuHistoricoResponseDTO> listar(Authentication auth) {
        return new Pagina<>(service.listar(Sessao.de(auth)), 1);
    }

    @Get("/{id}")
    public PneuHistoricoResponseDTO buscar(Authentication auth, @PathVariable Long id) {
        return service.buscar(Sessao.de(auth), id);
    }
}
