package br.com.iloca.cadastros.controllers;

import br.com.iloca.cadastros.common.equipamentofoto.EquipamentoFotoResponseDTO;
import br.com.iloca.cadastros.common.equipamentofoto.FotosRequestDTO;
import br.com.iloca.cadastros.services.EquipamentoFotoService;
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
import java.util.List;

@Controller("/equipamentos")
@Tag(name = "Equipamento")
public class EquipamentoController {

    private final EquipamentoService service;

    private final EquipamentoFotoService fotos;

    private final br.com.iloca.cadastros.services.VendaAtivoService vendas;

    public EquipamentoController(EquipamentoService service, EquipamentoFotoService fotos,
                                 br.com.iloca.cadastros.services.VendaAtivoService vendas) {
        this.service = service;
        this.vendas = vendas;
        this.fotos = fotos;
    }

    @Post("/{id}/venda")
    public Mensagem vender(Authentication auth, @PathVariable Long id, @Body br.com.iloca.cadastros.common.equipamento.VendaAtivoRequestDTO body) {
        vendas.vender(Sessao.de(auth), id, body);
        return new Mensagem("Venda registrada.");
    }

    @Get("/{id}/fotos")
    public Pagina<EquipamentoFotoResponseDTO> fotos(Authentication auth, @PathVariable Long id) {
        return new Pagina<>(fotos.doVeiculo(Sessao.de(auth), id), 1);
    }

    @Put("/{id}/fotos")
    public Mensagem salvarFotos(Authentication auth, @PathVariable Long id, @Body FotosRequestDTO body) {
        fotos.salvarDoVeiculo(Sessao.de(auth), id, body.fotos());
        return new Mensagem("Fotos salvas.");
    }

    @Get
    public Pagina<EquipamentoResponseDTO> listar(Authentication auth) {
        return new Pagina<>(service.listar(Sessao.de(auth)), 1);
    }

    /** KM/horímetro do cadastro da frota, usados pelo plano de manutenção (operacao-service). */
    @Get("/leituras")
    public List<EquipamentoService.Leitura> leituras(Authentication auth) {
        return service.leituras(Sessao.de(auth));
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
