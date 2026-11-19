package br.com.iloca.financeiro.services;

import br.com.iloca.financeiro.common.acao.AcaoFinanceiraRequestDTO;
import br.com.iloca.financeiro.common.contabancaria.ContaBancaria;
import br.com.iloca.financeiro.common.movimentacaobancaria.MovimentacaoBancaria;
import br.com.iloca.financeiro.repositories.ContaBancariaLockRepository;
import br.com.iloca.financeiro.repositories.MovimentacaoBancariaRepository;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Acao;
import br.com.iloca.shared.security.ConfirmacaoSenha;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import io.micronaut.transaction.annotation.Transactional;
import jakarta.inject.Singleton;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;

/** Todo movimento de saldo passa por aqui: trava a conta, aplica o delta e grava a movimentação. */
@Singleton
public class ContaBancariaAcoesService {

    private final ContaBancariaLockRepository contas;
    private final MovimentacaoBancariaRepository movimentacoes;
    private final ConfirmacaoSenha confirmacaoSenha;
    private final Auditor auditor;

    public ContaBancariaAcoesService(ContaBancariaLockRepository contas, MovimentacaoBancariaRepository movimentacoes,
                                     ConfirmacaoSenha confirmacaoSenha, Auditor auditor) {
        this.contas = contas;
        this.movimentacoes = movimentacoes;
        this.confirmacaoSenha = confirmacaoSenha;
        this.auditor = auditor;
    }

    /** Conta da empresa, travada para atualização. Id de outra empresa = "não encontrada". */
    ContaBancaria travar(Long tenant, Long contaId) {
        if (contaId == null) throw ApiException.invalido("Selecione a conta bancária.");
        return contas.findByEmpresaIdAndIdForUpdate(tenant, contaId)
                .orElseThrow(() -> ApiException.invalido("Conta bancária não encontrada."));
    }

    java.util.Optional<ContaBancaria> travarOpcional(Long tenant, Long contaId) {
        return contas.findByEmpresaIdAndIdForUpdate(tenant, contaId);
    }

    void movimentar(ContaBancaria conta, BigDecimal delta, String tipo, String motivo, Sessao s, String refTipo, String refId) {
        BigDecimal anterior = conta.getSaldo() == null ? BigDecimal.ZERO : conta.getSaldo();
        BigDecimal novo = anterior.add(delta).setScale(2, RoundingMode.HALF_UP);
        conta.setSaldo(novo);
        MovimentacaoBancaria m = new MovimentacaoBancaria();
        m.setEmpresaId(conta.getEmpresaId());
        m.setData(LocalDateTime.now());
        m.setUsuario(trunc(s.nome(), 45));
        m.setTipo(tipo);
        m.setValor(delta.abs());
        m.setMotivo(trunc(motivo, 255));
        m.setContaId(conta.getId());
        m.setSaldoAnterior(anterior);
        m.setSaldoNovo(novo);
        m.setRefTipo(refTipo);
        m.setRefId(refId);
        movimentacoes.save(m);
    }

    /** Acerto manual de saldo: exige motivo, a senha do próprio usuário e fica na auditoria. */
    @Transactional
    public void acertar(Sessao s, String authorization, Long contaId, AcaoFinanceiraRequestDTO r) {
        Long tenant = s.exigir("fluxo", Acao.EDITAR);
        String motivo = Motivos.exigir(r.motivo());
        BigDecimal novoSaldo = Conv.decimal(r.novoSaldo(), "novo_saldo");
        if (novoSaldo == null) throw ApiException.invalido("Informe o novo saldo.");
        confirmacaoSenha.exigir(authorization, r.senha());
        ContaBancaria conta = travar(tenant, contaId);
        BigDecimal anterior = conta.getSaldo() == null ? BigDecimal.ZERO : conta.getSaldo();
        BigDecimal delta = novoSaldo.subtract(anterior);
        if (delta.signum() == 0) throw ApiException.invalido("O novo saldo é igual ao saldo atual.");
        movimentar(conta, delta, "acerto", motivo, s, "acerto", String.valueOf(contaId));
        auditor.registrar(s, "ACERTO_SALDO", "contas_bancarias", contaId,
                "%s: saldo %s -> %s. Motivo: %s".formatted(conta.getNome(), anterior, novoSaldo, motivo));
    }

    private static String trunc(String s, int max) {
        return s == null ? null : s.substring(0, Math.min(s.length(), max));
    }
}
