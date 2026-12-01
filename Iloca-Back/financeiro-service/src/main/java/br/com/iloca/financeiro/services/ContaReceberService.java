package br.com.iloca.financeiro.services;

import br.com.iloca.financeiro.common.contareceber.ContaReceber;
import br.com.iloca.financeiro.common.contareceber.ContaReceberRequestDTO;
import br.com.iloca.financeiro.common.contareceber.ContaReceberResponseDTO;
import br.com.iloca.financeiro.repositories.ContaReceberRepository;
import br.com.iloca.financeiro.repositories.PrejuizoRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;
import br.com.iloca.shared.sequence.SequenciaService;
import br.com.iloca.shared.util.Ids;

@Singleton
public class ContaReceberService extends CrudService<ContaReceber, String, ContaReceberRequestDTO, ContaReceberResponseDTO> {

    private final SequenciaService sequencias;

    private final PrejuizoRepository prejuizos;

    public ContaReceberService(ContaReceberRepository repository, Auditor auditor, SequenciaService sequencias,
                               PrejuizoRepository prejuizos) {
        super(repository, auditor, "contas_receber");
        this.sequencias = sequencias;
        this.prejuizos = prejuizos;
    }

    /** Excluir a conta atrasada exclui junto a inadimplência que ela gerou. */
    @Override
    protected void antesDeExcluir(ContaReceber conta, Sessao sessao) {
        if (!"atrasado".equals(conta.getStatus()) || conta.getPrejuizoId() == null) return;
        prejuizos.findByIdAndEmpresaId(conta.getPrejuizoId(), conta.getEmpresaId())
                .filter(p -> conta.getId().equals(p.getContaReceberId()))
                .ifPresent(p -> prejuizos.deleteByIdAndEmpresaId(p.getId(), p.getEmpresaId()));
    }

    @Override
    protected ContaReceber nova() {
        return new ContaReceber();
    }

    @Override
    protected void aplicar(ContaReceber entidade, ContaReceberRequestDTO r) {
        if (r.dataVencimento() != null) entidade.setDataVencimento(Conv.data(r.dataVencimento(), "data_vencimento"));
        if (r.vendaId() != null) entidade.setVendaId(r.vendaId());
        if (r.numero() != null) entidade.setNumero(r.numero());
        if (r.contratoId() != null) entidade.setContratoId(r.contratoId());
        if (r.cliente() != null) entidade.setCliente(r.cliente());
        if (r.competencia() != null) entidade.setCompetencia(r.competencia());
        if (r.valorTotal() != null) entidade.setValorTotal(Conv.decimal(r.valorTotal(), "valor_total"));
        if (r.observacoes() != null) entidade.setObservacoes(r.observacoes());
        if (r.dataEmissao() != null) entidade.setDataEmissao(Conv.dataHora(r.dataEmissao(), "data_emissao"));
        if (r.criadoEm() != null) entidade.setCriadoEm(Conv.dataHora(r.criadoEm(), "criado_em"));
        if (r.atualizadoEm() != null) entidade.setAtualizadoEm(Conv.dataHora(r.atualizadoEm(), "atualizado_em"));
    }

    @Override
    protected ContaReceberResponseDTO responder(ContaReceber entidade) {
        return new ContaReceberResponseDTO(entidade.getId(),
                entidade.getDataVencimento(),
                entidade.getVencimentoOriginal(),
                entidade.getDataRecebimento(),
                entidade.getContaBancoId(),
                entidade.getMedicaoId(),
                entidade.getPrejuizoId(),
                entidade.getVendaId(),
                entidade.getNumero(),
                entidade.getContratoId(),
                entidade.getCliente(),
                entidade.getCompetencia(),
                entidade.getValorTotal(),
                entidade.getStatus(),
                entidade.getObservacoes(),
                entidade.getDataEmissao(),
                entidade.getCriadoEm(),
                entidade.getAtualizadoEm());
    }

    @Override
    protected String idDe(ContaReceber entidade) {
        return entidade.getId();
    }

    @Override
    protected String resumo(ContaReceber entidade) {
        return "ContaReceber " + entidade.getId() + " - " + entidade.getNumero();
    }

    @Override
    protected void antesDeCriar(ContaReceber entidade, ContaReceberRequestDTO r, Sessao sessao) {
        entidade.setId(Ids.novo());
        if (entidade.getCliente() == null || entidade.getCliente().isBlank()) throw ApiException.invalido("Informe o campo cliente.");
        if (entidade.getCompetencia() == null || entidade.getCompetencia().isBlank()) throw ApiException.invalido("Informe o campo competencia.");
        if (entidade.getDataEmissao() == null) throw ApiException.invalido("Informe o campo data_emissao.");
        if (entidade.getNumero() == null || entidade.getNumero().isBlank()) {
            entidade.setNumero(sequencias.proximo(entidade.getEmpresaId(), "REC"));
        }

    }
}
