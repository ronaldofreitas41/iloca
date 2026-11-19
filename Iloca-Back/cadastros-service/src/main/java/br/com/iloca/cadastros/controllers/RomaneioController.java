package br.com.iloca.cadastros.controllers;

import br.com.iloca.cadastros.common.romaneio.RomaneioRequestDTO;
import br.com.iloca.cadastros.common.romaneio.RomaneioResponseDTO;
import br.com.iloca.cadastros.services.RomaneioService;
import br.com.iloca.shared.crud.Pagina;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.annotation.*;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;
import br.com.iloca.shared.crud.Mensagem;
import io.micronaut.http.HttpStatus;

@Controller("/romaneios")
@Tag(name = "Romaneio")
public class RomaneioController {

    private final RomaneioService service;

    public RomaneioController(RomaneioService service) {
        this.service = service;
    }

    @Get
    public Pagina<RomaneioResponseDTO> listar(Authentication auth) {
        return new Pagina<>(service.listar(Sessao.de(auth)), 1);
    }

    @Get("/{id}")
    public RomaneioResponseDTO buscar(Authentication auth, @PathVariable Long id) {
        return service.buscar(Sessao.de(auth), id);
    }

    @Post
    @Status(HttpStatus.CREATED)
    public RomaneioResponseDTO criar(Authentication auth, @Body RomaneioRequestDTO body) {
        return service.criar(Sessao.de(auth), body);
    }

    @Put("/{id}")
    public RomaneioResponseDTO atualizar(Authentication auth, @PathVariable Long id, @Body RomaneioRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Patch("/{id}")
    public RomaneioResponseDTO editar(Authentication auth, @PathVariable Long id, @Body RomaneioRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Delete("/{id}")
    public Mensagem excluir(Authentication auth, @PathVariable Long id) {
        service.excluir(Sessao.de(auth), id);
        return new Mensagem("Registro excluído com sucesso.");
    }
}
