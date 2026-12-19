package br.com.iloca.financeiro.services;

import br.com.iloca.financeiro.clients.OperacaoClient;
import br.com.iloca.financeiro.common.acao.AcaoFinanceiraRequestDTO;
import br.com.iloca.financeiro.common.contabancaria.ContaBancaria;
import br.com.iloca.financeiro.common.contareceber.ContaReceber;
import br.com.iloca.financeiro.common.prejuizo.Prejuizo;
import br.com.iloca.financeiro.repositories.ContaReceberLockRepository;
import br.com.iloca.financeiro.repositories.ContaReceberRepository;
import br.com.iloca.financeiro.repositories.PrejuizoRepository;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Acao;
import br.com.iloca.shared.security.AcoesPermissao;
import br.com.iloca.shared.security.ConfirmacaoSenha;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.sequence.SequenciaService;
import br.com.iloca.shared.util.Conv;
import br.com.iloca.shared.util.Ids;
import io.micronaut.transaction.annotation.Transactional;
import io.micronaut.http.HttpStatus;
import io.micronaut.http.client.exceptions.HttpClientResponseException;
import jakarta.inject.Singleton;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Singleton
public class ContaReceberAcoesService {

    private static final String RECURSO = "contas_receber";
    private static final List<String> ABERTAS = List.of("pendente", "remarcado", "atrasado");

    private final ContaReceberRepository contasReceber;
    private final ContaReceberLockRepository travadas;
    private final PrejuizoRepository prejuizos;
    private final ContaBancariaAcoesService contas;
    private final SequenciaService sequencias;
    private final Auditor auditor;
    private final OperacaoClient operacao;
    private final ConfirmacaoSenha confirmacaoSenha;

    public ContaReceberAcoesService(ContaReceberRepository contasReceber, ContaReceberLockRepository travadas, PrejuizoRepository prejuizos,
                                    ContaBancariaAcoesService contas, SequenciaService sequencias, Auditor auditor,
                                    OperacaoClient operacao, ConfirmacaoSenha confirmacaoSenha) {
        this.confirmacaoSenha = confirmacaoSenha;
        this.operacao = operacao;
        this.contasReceber = contasReceber;
        this.travadas = travadas;
        this.prejuizos = prejuizos;
        this.contas = contas;
        this.sequencias = sequencias;
        this.auditor = auditor;
    }

    @Transactional
    public void receber(Sessao s, String id, AcaoFinanceiraRequestDTO r) {
        Long tenant = s.exigir(RECURSO, Acao.EDITAR);
        ContaReceber c = carregar(tenant, id);
        // conta atrasada (que está em Prejuízos) também pode ser recebida: é assim que ela sai de lá
        if (!ABERTAS.contains(c.getStatus())) throw ApiException.conflito("Apenas contas pendentes, remarcadas ou atrasadas podem ser recebidas.");
        ContaBancaria banco = contas.travar(tenant, Conv.longo(r.contaBancoId(), "conta_banco_id"));
        contas.movimentar(banco, c.getValorTotal(), "entrada", "Recebimento %s: %s".formatted(c.getNumero(), c.getCliente()), s, "conta_receber", id);
        LocalDate data = Conv.data(r.dataRecebimento(), "data_recebimento");
        c.setStatus("pago");
        c.setDataRecebimento(data == null ? LocalDate.now() : data);
        c.setContaBancoId(String.valueOf(banco.getId()));
        contasReceber.update(c);
        fecharPrejuizoSeQuitado(tenant, c.getPrejuizoId());
        auditor.registrar(s, "RECEBER", "contas_receber", id, "%s recebida: R$ %s (%s)".formatted(c.getNumero(), c.getValorTotal(), c.getCliente()));
    }

    @Transactional
    public void estornar(Sessao s, String authorization, String id, AcaoFinanceiraRequestDTO r) {
        s.exigir(RECURSO, Acao.VER);
        Long tenant = s.exigirAcao(AcoesPermissao.CONTAS_RECEBER_ESTORNAR, "estornar recebimentos");
        String motivo = Motivos.exigir(r.motivo());
        confirmacaoSenha.exigir(authorization, r.senha());
        ContaReceber c = carregar(tenant, id);
        if (!"pago".equals(c.getStatus())) throw ApiException.conflito("Apenas contas recebidas podem ser estornadas.");
        // o saldo é acertado na conta escolhida na tela; sem escolha, na conta que recebeu
        Long contaId = Conv.longo(r.contaBancoId(), "conta_banco_id");
        if (contaId == null && c.getContaBancoId() != null && c.getContaBancoId().matches("\\d+")) contaId = Long.valueOf(c.getContaBancoId());
        String acertada = "sem conta (saldo não alterado)";
        if (contaId != null) {
            var banco = contas.travar(tenant, contaId);
            contas.movimentar(banco, c.getValorTotal().negate(), "estorno", "Estorno recebimento %s: %s".formatted(c.getNumero(), motivo), s, "conta_receber", id);
            acertada = "saldo acertado na conta " + (banco.getNome() != null ? banco.getNome() : banco.getBanco());
        }
        boolean remarcada = c.getVencimentoOriginal() != null && c.getDataVencimento() != null
                && !c.getVencimentoOriginal().equals(c.getDataVencimento());
        Prejuizo prejuizo = c.getPrejuizoId() == null ? null : prejuizos.findByIdAndEmpresaId(c.getPrejuizoId(), tenant).orElse(null);
        // conta que veio de Prejuízos volta para lá (atrasada) ao estornar o recebimento
        boolean eraOriginal = prejuizo != null && id.equals(prejuizo.getContaReceberId());
        if (prejuizo != null && "recebido".equals(prejuizo.getStatus())) {
            prejuizo.setStatus(eraOriginal ? "aberto" : "negociado");
            prejuizos.update(prejuizo);
        }
        c.setStatus(eraOriginal ? "atrasado" : remarcada ? "remarcado" : "pendente");
        c.setDataRecebimento(null);
        c.setContaBancoId(null);
        contasReceber.update(c);
        auditor.registrar(s, "ESTORNAR", "contas_receber", id, "%s voltou para %s, %s. Motivo: %s".formatted(c.getNumero(), c.getStatus(), acertada, motivo));
    }

    @Transactional
    public void remarcar(Sessao s, String id, AcaoFinanceiraRequestDTO r) {
        Long tenant = s.exigir(RECURSO, Acao.EDITAR);
        String motivo = Motivos.exigir(r.motivo());
        LocalDate nova = Conv.data(r.novaData(), "nova_data");
        if (nova == null) throw ApiException.invalido("Informe a nova data de vencimento.");
        ContaReceber c = carregar(tenant, id);
        if (!List.of("pendente", "remarcado").contains(c.getStatus())) throw ApiException.conflito("Apenas contas pendentes podem ser remarcadas.");
        if (c.getVencimentoOriginal() == null) c.setVencimentoOriginal(c.getDataVencimento());
        c.setStatus("remarcado");
        c.setDataVencimento(nova);
        contasReceber.update(c);
        auditor.registrar(s, "REMARCAR", "contas_receber", id, "%s remarcada para %s. Motivo: %s".formatted(c.getNumero(), nova, motivo));
    }

    /**
     * Volta a medição de origem para "aguardando" (ação da tela de contas a receber). Quem decide é a operação, que
     * recusa se houver baixa; ao retornar, ela publica o evento e o financeiro remove esta conta.
     */
    public void retornarMedicao(Sessao s, String authorization, String id, AcaoFinanceiraRequestDTO r) {
        Long tenant = s.exigir(RECURSO, Acao.EDITAR);
        String motivo = Motivos.exigir(r.motivo());
        ContaReceber c = contasReceber.findByIdAndEmpresaId(id, tenant).orElseThrow(() -> ApiException.naoEncontrado("Conta a receber não encontrada."));
        if (c.getMedicaoId() == null) throw ApiException.invalido("Esta conta não foi gerada por uma medição.");
        try {
            operacao.acaoMedicao(authorization, c.getMedicaoId(), java.util.Map.of("acao", "retornar", "motivo", motivo));
        } catch (HttpClientResponseException e) {
            String msg = e.getResponse().getBody(java.util.Map.class).map(b -> String.valueOf(b.get("error"))).orElse("Não foi possível retornar a medição.");
            throw new ApiException(e.getStatus(), msg);
        } catch (RuntimeException e) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "O serviço de operação está indisponível. Tente novamente.");
        }
        auditor.registrar(s, "RETORNAR_MEDICAO", "contas_receber", id, c.getNumero() + ": medição " + c.getMedicaoId() + " retornada. Motivo: " + motivo);
    }

    /** ATRASADO: sai do fluxo/recebimentos e entra em prejuízos. */
    @Transactional
    public void marcarAtrasada(Sessao s, String id, AcaoFinanceiraRequestDTO r) {
        Long tenant = s.exigir(RECURSO, Acao.EDITAR);
        String motivo = Motivos.exigir(r.motivo());
        ContaReceber c = carregar(tenant, id);
        if (!List.of("pendente", "remarcado").contains(c.getStatus())) {
            throw ApiException.conflito("Apenas contas pendentes ou remarcadas podem ser marcadas como atrasadas.");
        }
        Prejuizo p = new Prejuizo();
        p.setEmpresaId(tenant);
        p.setNumero(sequencias.proximo(tenant, "PRJ"));
        p.setData(LocalDate.now());
        p.setDescricao("Inadimplência: %s - %s".formatted(c.getCliente(), c.getNumero() != null ? c.getNumero() : c.getId()));
        p.setValor(c.getValorTotal());
        p.setStatus("aberto");
        p.setObservacoes(motivo);
        p.setContaReceberId(c.getId());
        p.setCliente(c.getCliente());
        p.setVencimentoOriginal(c.getVencimentoOriginal() != null ? c.getVencimentoOriginal() : c.getDataVencimento());
        Prejuizo salvo = prejuizos.save(p);
        c.setStatus("atrasado");
        c.setPrejuizoId(salvo.getId());
        contasReceber.update(c);
        auditor.registrar(s, "ATRASADO", "contas_receber", id, "%s -> prejuízo %s. Motivo: %s".formatted(c.getNumero(), salvo.getNumero(), motivo));
    }

    /** Cria as parcelas de uma renegociação (usado por PrejuizoAcoesService, na mesma transação). */
    ContaReceber criarParcela(Long tenant, Prejuizo prejuizo, java.math.BigDecimal valor, LocalDate vencimento, String obs) {
        ContaReceber c = new ContaReceber();
        c.setEmpresaId(tenant);
        c.setId(Ids.novo());
        c.setNumero(sequencias.proximo(tenant, "REC"));
        c.setCliente(prejuizo.getCliente() != null ? prejuizo.getCliente() : "Renegociação");
        c.setCompetencia(vencimento.toString().substring(0, 7));
        c.setValorTotal(valor);
        c.setStatus("pendente");
        c.setObservacoes(obs);
        c.setDataEmissao(LocalDateTime.now());
        c.setDataVencimento(vencimento);
        c.setVencimentoOriginal(vencimento);
        c.setPrejuizoId(prejuizo.getId());
        return contasReceber.save(c);
    }

    /** O prejuízo fecha quando não resta conta ligada a ele sem receber. */
    void fecharPrejuizoSeQuitado(Long tenant, Long prejuizoId) {
        if (prejuizoId == null) return;
        if (travadas.countByEmpresaIdAndPrejuizoIdAndStatusIn(tenant, prejuizoId, ABERTAS) == 0) {
            prejuizos.findByIdAndEmpresaId(prejuizoId, tenant).ifPresent(p -> {
                p.setStatus("recebido");
                prejuizos.update(p);
            });
        }
    }

    private ContaReceber carregar(Long tenant, String id) {
        return travadas.findByEmpresaIdAndIdForUpdate(tenant, id).orElseThrow(() -> ApiException.naoEncontrado("Conta a receber não encontrada."));
    }
}
