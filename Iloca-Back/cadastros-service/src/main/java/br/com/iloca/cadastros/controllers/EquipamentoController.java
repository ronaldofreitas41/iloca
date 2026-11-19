package br.com.iloca.cadastros.controllers;

import br.com.iloca.cadastros.common.equipamento.EquipamentoRequestDTO;
import br.com.iloca.cadastros.common.equipamento.EquipamentoResponseDTO;
import br.com.iloca.cadastros.services.EquipamentoService;
import br.com.iloca.shared.crud.Pagina;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.annotation.*;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;
import br.com.iloca.shared.crud.Mensagem;
import io.micronaut.http.HttpStatus;

@Controller("/equipamentos")
@Tag(name = "Equipamento")
public class EquipamentoController {

    private final EquipamentoService service;

    public EquipamentoController(EquipamentoService service) {
        this.service = service;
    }

    @Get
    public Pagina<EquipamentoResponseDTO> listar(Authentication auth) {
        return new Pagina<>(service.listar(Sessao.de(auth)), 1);
    }

    @Get("/{id}")
    public EquipamentoResponseDTO buscar(Authentication auth, @PathVariable Long id) {
        return service.buscar(Sessao.de(auth), id);
    }

    @Post
    @Status(HttpStatus.CREATED)
    public EquipamentoResponseDTO criar(Authentication auth, @Body EquipamentoRequestDTO body) {
        return service.criar(Sessao.de(auth), body);
    }

    @Put("/{id}")
    public EquipamentoResponseDTO atualizar(Authentication auth, @PathVariable Long id, @Body EquipamentoRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Patch("/{id}")
    public EquipamentoResponseDTO editar(Authentication auth, @PathVariable Long id, @Body EquipamentoRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Delete("/{id}")
    public Mensagem excluir(Authentication auth, @PathVariable Long id) {
        service.excluir(Sessao.de(auth), id);
        return new Mensagem("Registro excluído com sucesso.");
    }
}
