package br.com.iloca.financeiro.controllers;

import br.com.iloca.financeiro.common.acao.AcaoFinanceiraRequestDTO;
import br.com.iloca.financeiro.common.despesa.BaixasMedicaoDTO;
import br.com.iloca.financeiro.common.despesa.DespesaParceladaRequestDTO;
import br.com.iloca.financeiro.common.despesa.QuitacaoLoteRequestDTO;
import br.com.iloca.financeiro.common.despesa.QuitacaoLoteResponseDTO;
import br.com.iloca.financeiro.services.*;
import br.com.iloca.shared.crud.Ok;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.HttpStatus;
import io.micronaut.http.annotation.*;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;

import java.util.List;
import java.util.Map;

/** Ações de negócio do financeiro (baixa, estorno, remarcação, negociação, acerto). O CRUD básico fica nos controllers por entidade. */
@Controller
@Tag(name = "Financeiro - ações")
public class FinanceiroAcoesController {

    private final DespesaAcoesService despesas;
    private final ContaReceberAcoesService contasReceber;
    private final PrejuizoAcoesService prejuizos;
    private final ContaBancariaAcoesService contasBancarias;
    private final LancamentoMedicaoService lancamentos;

    public FinanceiroAcoesController(DespesaAcoesService despesas, ContaReceberAcoesService contasReceber, PrejuizoAcoesService prejuizos,
                                     ContaBancariaAcoesService contasBancarias, LancamentoMedicaoService lancamentos) {
        this.despesas = despesas;
        this.contasReceber = contasReceber;
        this.prejuizos = prejuizos;
        this.contasBancarias = contasBancarias;
        this.lancamentos = lancamentos;
    }

    /** Despesa à vista ou parcelada. */
    @Post("/despesas/lancamento")
    @Status(HttpStatus.CREATED)
    public Map<String, List<Long>> lancarDespesa(Authentication auth, @Body DespesaParceladaRequestDTO body) {
        return Map.of("ids", despesas.lancar(Sessao.de(auth), body));
    }

    /** Quita várias despesas de uma vez; o valor pago pode ser menor que a soma (desconto na quitação). */
    @Post("/despesas/quitar-lote")
    public QuitacaoLoteResponseDTO quitarLote(Authentication auth, @Body QuitacaoLoteRequestDTO body) {
        return despesas.quitarEmLote(Sessao.de(auth), body);
    }

    /** { "acao": "baixar" | "estornar" | "renegociar", ... } */
    @Post("/despesas/{id}/acao")
    public Ok acaoDespesa(Authentication auth, @Header("Authorization") String authorization, @PathVariable Long id, @Body AcaoFinanceiraRequestDTO body) {
        Sessao s = Sessao.de(auth);
        switch (nome(body)) {
            case "baixar", "pagar" -> despesas.baixar(s, id, body); // "pagar" é o nome usado pela tela
            case "estornar" -> despesas.estornar(s, authorization, id, body);
            case "renegociar" -> despesas.renegociar(s, id, body);
            default -> throw ApiException.invalido("Ação inválida.");
        }
        return Ok.sim();
    }

    /** { "acao": "receber" | "estornar" | "remarcar" | "atrasar", ... } */
    @Post("/contas-receber/{id}/acao")
    public Ok acaoContaReceber(Authentication auth, @Header("Authorization") String authorization, @PathVariable String id, @Body AcaoFinanceiraRequestDTO body) {
        Sessao s = Sessao.de(auth);
        switch (nome(body)) {
            case "receber" -> contasReceber.receber(s, id, body);
            case "estornar" -> contasReceber.estornar(s, authorization, id, body);
            case "remarcar" -> contasReceber.remarcar(s, id, body);
            case "atrasar", "atrasado" -> contasReceber.marcarAtrasada(s, id, body);
            case "retornar_medicao" -> contasReceber.retornarMedicao(s, authorization, id, body);
            default -> throw ApiException.invalido("Ação inválida.");
        }
        return Ok.sim();
    }

    @Post("/prejuizos/{id}/negociar")
    @Status(HttpStatus.CREATED)
    public Map<String, List<String>> negociar(Authentication auth, @PathVariable Long id, @Body AcaoFinanceiraRequestDTO body) {
        return Map.of("contas", prejuizos.negociar(Sessao.de(auth), id, body));
    }

    /** Acerto manual de saldo: exige motivo e a senha do usuário. */
    @Post("/contas-bancarias/{id}/acerto")
    public Ok acerto(Authentication auth, @Header("Authorization") String authorization, @PathVariable Long id, @Body AcaoFinanceiraRequestDTO body) {
        contasBancarias.acertar(Sessao.de(auth), authorization, id, body);
        return Ok.sim();
    }

    /** Consulta do operacao-service antes de retornar uma medição. */
    @Get("/lancamentos-medicao/{medicaoId}/baixas")
    public BaixasMedicaoDTO baixas(Authentication auth, @PathVariable Long medicaoId) {
        return lancamentos.baixas(Sessao.de(auth), medicaoId);
    }

    private static String nome(AcaoFinanceiraRequestDTO body) {
        return body.acao() == null ? "" : body.acao().trim().toLowerCase();
    }
}
