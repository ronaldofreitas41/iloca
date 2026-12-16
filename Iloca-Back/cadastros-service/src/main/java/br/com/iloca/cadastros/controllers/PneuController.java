package br.com.iloca.cadastros.controllers;

import br.com.iloca.cadastros.common.pneu.PneuRequestDTO;
import br.com.iloca.cadastros.common.pneu.PneuResponseDTO;
import br.com.iloca.cadastros.services.PneuMovimentoService;
import br.com.iloca.cadastros.services.PneuService;
import io.micronaut.serde.annotation.Serdeable;
import com.fasterxml.jackson.annotation.JsonProperty;
import br.com.iloca.shared.crud.Pagina;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.annotation.*;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;
import br.com.iloca.shared.crud.Mensagem;
import io.micronaut.http.HttpStatus;
import br.com.iloca.shared.security.Acao;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Controller("/pneus")
@Tag(name = "Pneu")
public class PneuController {

    private final PneuService service;
    private final PneuMovimentoService movimentos;

    public PneuController(PneuService service, PneuMovimentoService movimentos) {
        this.service = service;
        this.movimentos = movimentos;
    }

    @Serdeable
    public record Motivo(@JsonProperty("motivo") String motivo) {}

    /** Saída por inutilização (exige "pneus:inutilizar"). */
    @Post("/{id}/inutilizar")
    public PneuResponseDTO inutilizar(Authentication auth, @PathVariable String id, @Body Motivo body) {
        return movimentos.inutilizar(Sessao.de(auth), id, body == null ? null : body.motivo());
    }

    /** Volta para o estoque pneu instalado ou em romaneio aberto (exige "pneus:retorno_estoque"). */
    @Post("/{id}/voltar-estoque")
    public PneuResponseDTO voltarEstoque(Authentication auth, @PathVariable String id) {
        return movimentos.voltarEstoque(Sessao.de(auth), id);
    }

    @Serdeable
    public record PneusDaOs(@JsonProperty("os_num") String osNum, @JsonProperty("placa") String placa,
                            @JsonProperty("pneu_ids") List<String> pneuIds, @JsonProperty("anteriores") List<String> anteriores) {}

    /** Chamado pelo operacao-service ao gravar a OS (exige edição em manutenção). */
    @Put("/os/{osId}")
    public Mensagem gravarOs(Authentication auth, @PathVariable String osId, @Body PneusDaOs body) {
        movimentos.sincronizarOs(Sessao.de(auth), Acao.EDITAR, osId, body.osNum(), body.placa(),
                conjunto(body.pneuIds()), conjunto(body.anteriores()));
        return new Mensagem("Pneus da OS atualizados.");
    }

    /** Chamado pelo operacao-service ao excluir a OS: os pneus voltam ao estoque. */
    @Delete("/os/{osId}")
    public Mensagem excluirOs(Authentication auth, @PathVariable String osId) {
        movimentos.sincronizarOs(Sessao.de(auth), Acao.EXCLUIR, osId, "OS excluída", null, Set.of(), Set.of());
        return new Mensagem("Pneus da OS devolvidos ao estoque.");
    }

    private static Set<String> conjunto(List<String> lista) {
        return lista == null ? Set.of() : new LinkedHashSet<>(lista);
    }

    @Get
    public Pagina<PneuResponseDTO> listar(Authentication auth) {
        return new Pagina<>(service.listar(Sessao.de(auth)), 1);
    }

    @Get("/{id}")
    public PneuResponseDTO buscar(Authentication auth, @PathVariable String id) {
        return service.buscar(Sessao.de(auth), id);
    }

    @Post
    @Status(HttpStatus.CREATED)
    public PneuResponseDTO criar(Authentication auth, @Body PneuRequestDTO body) {
        return service.criar(Sessao.de(auth), body);
    }

    @Put("/{id}")
    public PneuResponseDTO atualizar(Authentication auth, @PathVariable String id, @Body PneuRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Patch("/{id}")
    public PneuResponseDTO editar(Authentication auth, @PathVariable String id, @Body PneuRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Delete("/{id}")
    public Mensagem excluir(Authentication auth, @PathVariable String id) {
        service.excluir(Sessao.de(auth), id);
        return new Mensagem("Registro excluído com sucesso.");
    }
}
