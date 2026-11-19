package br.com.iloca.comercial.services;

import br.com.iloca.comercial.common.contrato.Contrato;
import br.com.iloca.comercial.common.contrato.ContratoRequestDTO;
import br.com.iloca.comercial.common.contrato.ContratoResponseDTO;
import br.com.iloca.comercial.repositories.ContratoRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;

@Singleton
public class ContratoService extends CrudService<Contrato, Long, ContratoRequestDTO, ContratoResponseDTO> {


    public ContratoService(ContratoRepository repository, Auditor auditor) {
        super(repository, auditor, "contratos");

    }

    @Override
    protected Contrato nova() {
        return new Contrato();
    }

    @Override
    protected void aplicar(Contrato entidade, ContratoRequestDTO r) {
        if (r.empresaEmitenteId() != null) entidade.setEmpresaEmitenteId(Conv.longo(r.empresaEmitenteId(), "empresa_emitente_id"));
        if (r.clienteId() != null) entidade.setClienteId(Conv.longo(r.clienteId(), "cliente_id"));
        if (r.equipamentoId() != null) entidade.setEquipamentoId(Conv.longo(r.equipamentoId(), "equipamento_id"));
        if (r.numero() != null) entidade.setNumero(r.numero());
        if (r.descricao() != null) entidade.setDescricao(r.descricao());
        if (r.dataInicio() != null) entidade.setDataInicio(Conv.data(r.dataInicio(), "data_inicio"));
        if (r.dataFim() != null) entidade.setDataFim(Conv.data(r.dataFim(), "data_fim"));
        if (r.valor() != null) entidade.setValor(Conv.decimal(r.valor(), "valor"));
        if (r.status() != null) entidade.setStatus(r.status());
        if (r.cicloMedicao() != null) entidade.setCicloMedicao(r.cicloMedicao());
        if (r.propostaId() != null) entidade.setPropostaId(r.propostaId());
        if (r.contratante() != null) entidade.setContratante(r.contratante());
        if (r.obra() != null) entidade.setObra(r.obra());
        if (r.aprovadoPor() != null) entidade.setAprovadoPor(r.aprovadoPor());
        if (r.aprovadoEm() != null) entidade.setAprovadoEm(Conv.dataHora(r.aprovadoEm(), "aprovado_em"));
        if (r.observacoes() != null) entidade.setObservacoes(r.observacoes());
        if (r.criadoEm() != null) entidade.setCriadoEm(Conv.dataHora(r.criadoEm(), "criado_em"));
        if (r.atualizadoEm() != null) entidade.setAtualizadoEm(Conv.dataHora(r.atualizadoEm(), "atualizado_em"));
    }

    @Override
    protected ContratoResponseDTO responder(Contrato entidade) {
        return new ContratoResponseDTO(entidade.getId(),
                entidade.getEmpresaEmitenteId(),
                entidade.getClienteId(),
                entidade.getEquipamentoId(),
                entidade.getNumero(),
                entidade.getDescricao(),
                entidade.getDataInicio(),
                entidade.getDataFim(),
                entidade.getValor(),
                entidade.getStatus(),
                entidade.getCicloMedicao(),
                entidade.getPropostaId(),
                entidade.getContratante(),
                entidade.getObra(),
                entidade.getAprovadoPor(),
                entidade.getAprovadoEm(),
                entidade.getObservacoes(),
                entidade.getCriadoEm(),
                entidade.getAtualizadoEm());
    }

    @Override
    protected Long idDe(Contrato entidade) {
        return entidade.getId();
    }

    @Override
    protected String resumo(Contrato entidade) {
        return "Contrato " + entidade.getId() + " - " + entidade.getNumero();
    }

    @Override
    protected void antesDeCriar(Contrato entidade, ContratoRequestDTO r, Sessao sessao) {


    }
}
