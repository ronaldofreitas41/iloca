package br.com.iloca.operacao.services;

import br.com.iloca.operacao.common.seguro.Seguro;
import br.com.iloca.operacao.common.seguro.SeguroRequestDTO;
import br.com.iloca.operacao.common.seguro.SeguroResponseDTO;
import br.com.iloca.operacao.repositories.SeguroRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;
import br.com.iloca.shared.util.Json;
import br.com.iloca.shared.sequence.SequenciaService;

@Singleton
public class SeguroService extends CrudService<Seguro, Long, SeguroRequestDTO, SeguroResponseDTO> {

    private final Json json;
    private final SequenciaService sequencias;

    public SeguroService(SeguroRepository repository, Auditor auditor, Json json, SequenciaService sequencias) {
        super(repository, auditor, "seguro");
        this.json = json;
        this.sequencias = sequencias;
    }

    @Override
    protected Seguro nova() {
        return new Seguro();
    }

    @Override
    protected void aplicar(Seguro entidade, SeguroRequestDTO r) {
        if (r.placas() != null) entidade.setPlacas(json.paraTexto(r.placas()));
        if (r.numero() != null) entidade.setNumero(r.numero());
        if (r.seguradora() != null) entidade.setSeguradora(r.seguradora());
        if (r.numeroApolice() != null) entidade.setNumeroApolice(r.numeroApolice());
        if (r.dataInicio() != null) entidade.setDataInicio(Conv.data(r.dataInicio(), "data_inicio"));
        if (r.dataFim() != null) entidade.setDataFim(Conv.data(r.dataFim(), "data_fim"));
        if (r.valor() != null) entidade.setValor(Conv.decimal(r.valor(), "valor"));
        if (r.franquia() != null) entidade.setFranquia(Conv.decimal(r.franquia(), "franquia"));
        if (r.status() != null) entidade.setStatus(r.status());
        if (r.observacoes() != null) entidade.setObservacoes(r.observacoes());
        if (r.criadoEm() != null) entidade.setCriadoEm(Conv.dataHora(r.criadoEm(), "criado_em"));
    }

    @Override
    protected SeguroResponseDTO responder(Seguro entidade) {
        return new SeguroResponseDTO(entidade.getId(),
                json.paraObjeto(entidade.getPlacas()),
                entidade.getNumero(),
                entidade.getSeguradora(),
                entidade.getNumeroApolice(),
                entidade.getDataInicio(),
                entidade.getDataFim(),
                entidade.getValor(),
                entidade.getFranquia(),
                entidade.getStatus(),
                entidade.getObservacoes(),
                entidade.getCriadoEm());
    }

    @Override
    protected Long idDe(Seguro entidade) {
        return entidade.getId();
    }

    @Override
    protected String resumo(Seguro entidade) {
        return "Seguro " + entidade.getId() + " - " + entidade.getNumero();
    }

    @Override
    protected void antesDeCriar(Seguro entidade, SeguroRequestDTO r, Sessao sessao) {
        if (entidade.getNumero() == null || entidade.getNumero().isBlank()) {
            entidade.setNumero(sequencias.proximo(entidade.getEmpresaId(), "SEG"));
        }

    }
}
