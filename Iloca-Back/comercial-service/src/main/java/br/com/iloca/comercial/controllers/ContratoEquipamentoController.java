package br.com.iloca.comercial.controllers;

import br.com.iloca.comercial.common.contratoequipamento.ContratoEquipamentoRequestDTO;
import br.com.iloca.comercial.common.contratoequipamento.ContratoEquipamentoResponseDTO;
import br.com.iloca.comercial.services.ContratoEquipamentoService;
import br.com.iloca.shared.crud.Pagina;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.annotation.*;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;
import br.com.iloca.shared.crud.Mensagem;
import io.micronaut.http.HttpStatus;

@Controller("/contrato-equipamentos")
@Tag(name = "ContratoEquipamento")
public class ContratoEquipamentoController {

    private final ContratoEquipamentoService service;

    public ContratoEquipamentoController(ContratoEquipamentoService service) {
        this.service = service;
    }

    @Get
    public Pagina<ContratoEquipamentoResponseDTO> listar(Authentication auth) {
        return new Pagina<>(service.listar(Sessao.de(auth)), 1);
    }

    @Get("/{id}")
    public ContratoEquipamentoResponseDTO buscar(Authentication auth, @PathVariable Long id) {
        return service.buscar(Sessao.de(auth), id);
    }

    @Post
    @Status(HttpStatus.CREATED)
    public ContratoEquipamentoResponseDTO criar(Authentication auth, @Body ContratoEquipamentoRequestDTO body) {
        return service.criar(Sessao.de(auth), body);
    }

    @Put("/{id}")
    public ContratoEquipamentoResponseDTO atualizar(Authentication auth, @PathVariable Long id, @Body ContratoEquipamentoRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Patch("/{id}")
    public ContratoEquipamentoResponseDTO editar(Authentication auth, @PathVariable Long id, @Body ContratoEquipamentoRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Delete("/{id}")
    public Mensagem excluir(Authentication auth, @PathVariable Long id) {
        service.excluir(Sessao.de(auth), id);
        return new Mensagem("Registro excluído com sucesso.");
    }
}
