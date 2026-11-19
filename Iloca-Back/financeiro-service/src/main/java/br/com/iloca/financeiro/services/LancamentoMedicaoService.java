package br.com.iloca.financeiro.services;

import br.com.iloca.financeiro.common.contareceber.ContaReceber;
import br.com.iloca.financeiro.common.despesa.BaixasMedicaoDTO;
import br.com.iloca.financeiro.common.despesa.Despesa;
import br.com.iloca.financeiro.kafka.event.MedicaoAprovadaEventDTO;
import br.com.iloca.financeiro.kafka.event.MedicaoRetornadaEventDTO;
import br.com.iloca.financeiro.repositories.ContaReceberLockRepository;
import br.com.iloca.financeiro.repositories.ContaReceberRepository;
import br.com.iloca.financeiro.repositories.DespesaLockRepository;
import br.com.iloca.financeiro.repositories.DespesaRepository;
import br.com.iloca.shared.security.Acao;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.sequence.SequenciaService;
import br.com.iloca.shared.util.Ids;
import io.micronaut.transaction.annotation.Transactional;
import jakarta.inject.Singleton;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.time.LocalDate;
import java.time.LocalDateTime;

/** Reage aos eventos de medição do operacao-service. Os handlers são idempotentes (Kafka entrega ao menos uma vez). */
@Singleton
public class LancamentoMedicaoService {

    private static final Logger LOG = LoggerFactory.getLogger(LancamentoMedicaoService.class);

    private final ContaReceberRepository contasReceber;
    private final ContaReceberLockRepository receberLock;
    private final DespesaRepository despesas;
    private final DespesaLockRepository despesasLock;
    private final SequenciaService sequencias;

    public LancamentoMedicaoService(ContaReceberRepository contasReceber, ContaReceberLockRepository receberLock,
                                    DespesaRepository despesas, DespesaLockRepository despesasLock, SequenciaService sequencias) {
        this.contasReceber = contasReceber;
        this.receberLock = receberLock;
        this.despesas = despesas;
        this.despesasLock = despesasLock;
        this.sequencias = sequencias;
    }

    @Transactional
    public void aprovada(MedicaoAprovadaEventDTO e) {
        Long t = e.empresaId();
        if (t == null || e.medicaoId() == null) {
            LOG.warn("Evento de medição aprovada ignorado: sem empresa/medição.");
            return;
        }
        if (receberLock.existsByEmpresaIdAndMedicaoId(t, e.medicaoId()) || despesasLock.existsByEmpresaIdAndMedicaoId(t, e.medicaoId())) {
            LOG.info("Medição {} já lançada; evento duplicado ignorado.", e.medicaoId());
            return;
        }
        if (e.receber() != null) {
            var r = e.receber();
            ContaReceber c = new ContaReceber();
            c.setEmpresaId(t);
            c.setId(Ids.novo());
            c.setNumero(sequencias.proximo(t, "REC"));
            c.setCliente(r.cliente() == null || r.cliente().isBlank() ? "Medição" : r.cliente());
            c.setCompetencia(r.competencia());
            c.setValorTotal(r.valor());
            c.setStatus("pendente");
            c.setObservacoes(r.observacoes());
            c.setDataEmissao(r.emissao() == null ? LocalDateTime.now() : r.emissao().atStartOfDay());
            c.setDataVencimento(r.vencimento());
            c.setVencimentoOriginal(r.vencimento());
            c.setMedicaoId(e.medicaoId());
            contasReceber.save(c);
        }
        if (e.despesas() != null) {
            for (var item : e.despesas()) {
                Despesa d = new Despesa();
                d.setEmpresaId(t);
                d.setDescricao(item.descricao() == null ? null : item.descricao().substring(0, Math.min(255, item.descricao().length())));
                d.setCategoria(item.categoria());
                d.setFornecedor(item.fornecedor());
                d.setDataCompetencia(item.competencia());
                d.setDataVencimento(item.vencimento() == null ? LocalDate.now() : item.vencimento());
                d.setValor(item.valor());
                d.setStatusDisp("pendente");
                d.setPlaca(item.placa());
                d.setMedicaoId(e.medicaoId());
                d.setOrigem(item.origem());
                d.setNumDesp(sequencias.proximo(t, "DESP"));
                despesas.save(d);
            }
        }
    }

    /** Remove os lançamentos de medições retornadas, a menos que algum já tenha sido baixado. */
    @Transactional
    public void retornada(MedicaoRetornadaEventDTO e) {
        Long t = e.empresaId();
        if (t == null || e.medicaoIds() == null) return;
        for (Long id : e.medicaoIds()) {
            BaixasMedicaoDTO baixas = baixas(t, id);
            if (baixas.recebimentoBaixado() || baixas.pagamentoBaixado()) {
                LOG.warn("Medição {} retornada, mas há lançamento já baixado: lançamentos mantidos para conferência.", id);
                continue;
            }
            if (e.removerContaReceber()) receberLock.deleteByEmpresaIdAndMedicaoId(t, id);
            despesasLock.deleteByEmpresaIdAndMedicaoId(t, id);
        }
    }

    @Transactional
    public BaixasMedicaoDTO baixas(Sessao s, Long medicaoId) {
        Long t = s.tenant();
        if (!s.pode("contas_receber", Acao.VER) && !s.pode("medicoes", Acao.VER)) s.exigir("contas_receber", Acao.VER);
        return baixas(t, medicaoId);
    }

    BaixasMedicaoDTO baixas(Long t, Long medicaoId) {
        return new BaixasMedicaoDTO(
                receberLock.countByEmpresaIdAndMedicaoIdAndStatus(t, medicaoId, "pago") > 0,
                despesasLock.countByEmpresaIdAndMedicaoIdAndStatusDisp(t, medicaoId, "pago") > 0);
    }
}
