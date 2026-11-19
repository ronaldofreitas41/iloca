package br.com.iloca.financeiro.services;

import br.com.iloca.financeiro.common.investimento.Investimento;
import br.com.iloca.financeiro.common.investimento.InvestimentoRequestDTO;
import br.com.iloca.financeiro.common.investimento.InvestimentoResponseDTO;
import br.com.iloca.financeiro.repositories.InvestimentoRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;

@Singleton
public class InvestimentoService extends CrudService<Investimento, Long, InvestimentoRequestDTO, InvestimentoResponseDTO> {


    public InvestimentoService(InvestimentoRepository repository, Auditor auditor) {
        super(repository, auditor, "fluxo");

    }

    @Override
    protected Investimento nova() {
        return new Investimento();
    }

    @Override
    protected void aplicar(Investimento entidade, InvestimentoRequestDTO r) {
        if (r.empresaEmitenteId() != null) entidade.setEmpresaEmitenteId(Conv.longo(r.empresaEmitenteId(), "empresa_emitente_id"));
        if (r.descricao() != null) entidade.setDescricao(r.descricao());
        if (r.tipo() != null) entidade.setTipo(r.tipo());
        if (r.dataInicio() != null) entidade.setDataInicio(Conv.data(r.dataInicio(), "data_inicio"));
        if (r.dataFim() != null) entidade.setDataFim(Conv.data(r.dataFim(), "data_fim"));
        if (r.valorTotal() != null) entidade.setValorTotal(Conv.decimal(r.valorTotal(), "valor_total"));
        if (r.valorPago() != null) entidade.setValorPago(Conv.decimal(r.valorPago(), "valor_pago"));
        if (r.valorPendente() != null) entidade.setValorPendente(Conv.decimal(r.valorPendente(), "valor_pendente"));
        if (r.status() != null) entidade.setStatus(r.status());
        if (r.observacoes() != null) entidade.setObservacoes(r.observacoes());
        if (r.criadoEm() != null) entidade.setCriadoEm(Conv.dataHora(r.criadoEm(), "criado_em"));
    }

    @Override
    protected InvestimentoResponseDTO responder(Investimento entidade) {
        return new InvestimentoResponseDTO(entidade.getId(),
                entidade.getEmpresaEmitenteId(),
                entidade.getDescricao(),
                entidade.getTipo(),
                entidade.getDataInicio(),
                entidade.getDataFim(),
                entidade.getValorTotal(),
                entidade.getValorPago(),
                entidade.getValorPendente(),
                entidade.getStatus(),
                entidade.getObservacoes(),
                entidade.getCriadoEm());
    }

    @Override
    protected Long idDe(Investimento entidade) {
        return entidade.getId();
    }

    @Override
    protected String resumo(Investimento entidade) {
        return "Investimento " + entidade.getId() + " - " + entidade.getDescricao();
    }

    @Override
    protected void antesDeCriar(Investimento entidade, InvestimentoRequestDTO r, Sessao sessao) {


    }
}
