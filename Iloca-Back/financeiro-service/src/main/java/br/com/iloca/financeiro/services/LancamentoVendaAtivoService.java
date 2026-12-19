package br.com.iloca.financeiro.services;

import br.com.iloca.financeiro.common.contareceber.ContaReceber;
import br.com.iloca.financeiro.kafka.event.AtivoVendidoEventDTO;
import br.com.iloca.financeiro.repositories.ContaReceberRepository;
import br.com.iloca.shared.sequence.SequenciaService;
import br.com.iloca.shared.util.Ids;
import io.micronaut.transaction.annotation.Transactional;
import jakarta.inject.Singleton;

/** Parcelas da venda de ativo no Contas a Receber. Idempotente pelo venda_id (Kafka entrega ao menos uma vez). */
@Singleton
public class LancamentoVendaAtivoService {

    private final ContaReceberRepository contas;
    private final SequenciaService sequencias;

    public LancamentoVendaAtivoService(ContaReceberRepository contas, SequenciaService sequencias) {
        this.contas = contas;
        this.sequencias = sequencias;
    }

    @Transactional
    public void gerar(AtivoVendidoEventDTO e) {
        if (e.empresaId() == null || e.vendaId() == null || e.parcelas() == null) return;
        if (!contas.findByEmpresaIdAndVendaId(e.empresaId(), e.vendaId()).isEmpty()) return;
        int total = e.parcelas().size();
        for (int i = 0; i < total; i++) {
            var parcela = e.parcelas().get(i);
            ContaReceber c = new ContaReceber();
            c.setEmpresaId(e.empresaId());
            c.setId(Ids.novo());
            c.setNumero(sequencias.proximo(e.empresaId(), "REC"));
            c.setVendaId(e.vendaId());
            c.setCliente(e.cliente());
            c.setCompetencia(parcela.vencimento().toString().substring(0, 7));
            c.setValorTotal(parcela.valor());
            c.setStatus("pendente");
            c.setObservacoes(e.descricao() + (total > 1 ? " (" + (i + 1) + "/" + total + ")" : ""));
            c.setDataEmissao(e.dataVenda().atStartOfDay());
            c.setDataVencimento(parcela.vencimento());
            c.setVencimentoOriginal(parcela.vencimento());
            contas.save(c);
        }
    }
}
