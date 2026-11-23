package br.com.iloca.auditoria.controllers;

import br.com.iloca.auditoria.common.auditoria.AuditoriaPaginaDTO;
import br.com.iloca.auditoria.common.auditoria.AutoriaDTO;
import br.com.iloca.auditoria.services.AuditoriaConsultaService;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.core.annotation.Nullable;
import io.micronaut.http.annotation.Controller;
import io.micronaut.http.annotation.Get;
import io.micronaut.http.annotation.QueryValue;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;

import java.util.List;

@Controller("/auditoria")
@Tag(name = "Auditoria")
public class AuditoriaController {

    private final AuditoriaConsultaService service;

    public AuditoriaController(AuditoriaConsultaService service) {
        this.service = service;
    }

    /** Quem criou/alterou cada registro de um módulo. Exige apenas acesso ao módulo informado. */
    @Get("/autoria")
    public List<AutoriaDTO> autoria(Authentication auth, @QueryValue String modulo) {
        return service.autoria(Sessao.de(auth), modulo);
    }

    /** Trilha somente leitura. Filtros: usuario, modulo, acao, inicio/fim (AAAA-MM-DD), busca, pagina, limite (até 5000). */
    @Get
    public AuditoriaPaginaDTO listar(Authentication auth,
                                     @Nullable @QueryValue String usuario, @Nullable @QueryValue String modulo,
                                     @Nullable @QueryValue String acao, @Nullable @QueryValue String inicio,
                                     @Nullable @QueryValue String fim, @Nullable @QueryValue String busca,
                                     @Nullable @QueryValue Integer pagina, @Nullable @QueryValue Integer limite) {
        return service.consultar(Sessao.de(auth), usuario, modulo, acao, inicio, fim, busca, pagina, limite);
    }
}
