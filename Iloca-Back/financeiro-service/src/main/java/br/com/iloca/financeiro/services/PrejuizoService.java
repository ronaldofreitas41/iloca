package br.com.iloca.financeiro.services;

import br.com.iloca.financeiro.common.contareceber.ContaReceber;
import br.com.iloca.financeiro.common.prejuizo.Prejuizo;
import br.com.iloca.financeiro.common.prejuizo.PrejuizoRequestDTO;
import br.com.iloca.financeiro.common.prejuizo.PrejuizoResponseDTO;
import br.com.iloca.financeiro.repositories.ContaReceberRepository;
import br.com.iloca.financeiro.repositories.PrejuizoRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;
import br.com.iloca.shared.sequence.SequenciaService;

@Singleton
public class PrejuizoService extends CrudService<Prejuizo, Long, PrejuizoRequestDTO, PrejuizoResponseDTO> {

    private final SequenciaService sequencias;

    private final ContaReceberRepository contasReceber;

    public PrejuizoService(PrejuizoRepository repository, Auditor auditor, SequenciaService sequencias,
                           ContaReceberRepository contasReceber) {
        super(repository, auditor, "prejuizos");
        this.sequencias = sequencias;
        this.contasReceber = contasReceber;
    }

    /**
     * Ao excluir a inadimplência, a conta atrasada volta para Contas a Receber (o valor não some) e nenhuma conta
     * fica apontando para o registro apagado. Parcelas já negociadas continuam como estão.
     */
    @Override
    protected void antesDeExcluir(Prejuizo prejuizo, Sessao sessao) {
        for (ContaReceber c : contasReceber.findByEmpresaIdAndPrejuizoId(prejuizo.getEmpresaId(), prejuizo.getId())) {
            if ("atrasado".equals(c.getStatus())) {
                boolean remarcada = c.getVencimentoOriginal() != null && c.getDataVencimento() != null
                        && !c.getVencimentoOriginal().equals(c.getDataVencimento());
                c.setStatus(remarcada ? "remarcado" : "pendente");
            }
            c.setPrejuizoId(null);
            contasReceber.update(c);
        }
    }

    @Override
    protected Prejuizo nova() {
        return new Prejuizo();
    }

    @Override
    protected void aplicar(Prejuizo entidade, PrejuizoRequestDTO r) {
        if (r.cliente() != null) entidade.setCliente(r.cliente());
        if (r.vencimentoOriginal() != null) entidade.setVencimentoOriginal(Conv.data(r.vencimentoOriginal(), "vencimento_original"));
        if (r.numero() != null) entidade.setNumero(r.numero());
        if (r.equipamentoId() != null) entidade.setEquipamentoId(Conv.longo(r.equipamentoId(), "equipamento_id"));
        if (r.funcionarioId() != null) entidade.setFuncionarioId(Conv.longo(r.funcionarioId(), "funcionario_id"));
        if (r.data() != null) entidade.setData(Conv.data(r.data(), "data"));
        if (r.descricao() != null) entidade.setDescricao(r.descricao());
        if (r.valor() != null) entidade.setValor(Conv.decimal(r.valor(), "valor"));
        if (r.observacoes() != null) entidade.setObservacoes(r.observacoes());
        if (r.criadoEm() != null) entidade.setCriadoEm(Conv.dataHora(r.criadoEm(), "criado_em"));
    }

    @Override
    protected PrejuizoResponseDTO responder(Prejuizo entidade) {
        return new PrejuizoResponseDTO(entidade.getId(),
                entidade.getContaReceberId(),
                entidade.getCliente(),
                entidade.getVencimentoOriginal(),
                entidade.getNegociadoEm(),
                entidade.getNumero(),
                entidade.getEquipamentoId(),
                entidade.getFuncionarioId(),
                entidade.getData(),
                entidade.getDescricao(),
                entidade.getValor(),
                entidade.getStatus(),
                entidade.getObservacoes(),
                entidade.getCriadoEm());
    }

    @Override
    protected Long idDe(Prejuizo entidade) {
        return entidade.getId();
    }

    @Override
    protected String resumo(Prejuizo entidade) {
        return "Prejuizo " + entidade.getId() + " - " + entidade.getCliente();
    }

    @Override
    protected void antesDeCriar(Prejuizo entidade, PrejuizoRequestDTO r, Sessao sessao) {
        if (entidade.getNumero() == null || entidade.getNumero().isBlank()) {
            entidade.setNumero(sequencias.proximo(entidade.getEmpresaId(), "PRJ"));
        }

    }
}
