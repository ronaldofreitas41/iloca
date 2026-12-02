package br.com.iloca.financeiro.services;

import br.com.iloca.financeiro.common.despesa.Despesa;
import br.com.iloca.financeiro.kafka.event.FinanciamentoGeradoEventDTO;
import br.com.iloca.financeiro.repositories.DespesaRepository;
import br.com.iloca.shared.sequence.SequenciaService;
import io.micronaut.transaction.annotation.Transactional;
import jakarta.inject.Singleton;

import java.util.UUID;

/** Parcelas de financiamento da frota no Contas a Pagar. Idempotente pela origem (Kafka entrega ao menos uma vez). */
@Singleton
public class LancamentoFinanciamentoService {

    private final DespesaRepository despesas;
    private final SequenciaService sequencias;

    public LancamentoFinanciamentoService(DespesaRepository despesas, SequenciaService sequencias) {
        this.despesas = despesas;
        this.sequencias = sequencias;
    }

    @Transactional
    public void gerar(FinanciamentoGeradoEventDTO e) {
        if (e.empresaId() == null || e.origem() == null || e.parcelas() == null) return;
        if (despesas.existsByEmpresaIdAndOrigem(e.empresaId(), e.origem())) return;
        int total = e.parcelas().size();
        String grupo = total > 1 ? "G" + UUID.randomUUID().toString().replace("-", "").substring(0, 10).toUpperCase() : null;
        for (int i = 0; i < total; i++) {
            var parcela = e.parcelas().get(i);
            String descricao = e.descricao() + (total > 1 ? " (" + (i + 1) + "/" + total + ")" : "");
            Despesa d = new Despesa();
            d.setEmpresaId(e.empresaId());
            d.setDescricao(descricao.substring(0, Math.min(255, descricao.length())));
            d.setCategoria("Financiamento");
            d.setFornecedor(e.fornecedor());
            d.setDataVencimento(parcela.vencimento());
            d.setValor(parcela.valor());
            d.setStatusDisp("pendente");
            d.setPlaca(e.placa());
            d.setAntigo(false);
            d.setOrigem(e.origem());
            d.setGrupoParcela(grupo);
            if (total > 1) {
                d.setParcelaNum(i + 1);
                d.setParcelaTotal(total);
            }
            d.setNumDesp(sequencias.proximo(e.empresaId(), "DESP"));
            despesas.save(d);
        }
    }
}
