package br.com.iloca.cadastros.services;

import br.com.iloca.cadastros.common.romaneio.Romaneio;
import br.com.iloca.cadastros.common.romaneio.RomaneioRequestDTO;
import br.com.iloca.cadastros.common.romaneio.RomaneioResponseDTO;
import br.com.iloca.cadastros.repositories.RomaneioRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;
import br.com.iloca.shared.sequence.SequenciaService;

@Singleton
public class RomaneioService extends CrudService<Romaneio, Long, RomaneioRequestDTO, RomaneioResponseDTO> {

    private final SequenciaService sequencias;

    public RomaneioService(RomaneioRepository repository, Auditor auditor, SequenciaService sequencias) {
        super(repository, auditor, "pneus");
        this.sequencias = sequencias;
    }

    @Override
    protected Romaneio nova() {
        return new Romaneio();
    }

    @Override
    protected void aplicar(Romaneio entidade, RomaneioRequestDTO r) {
        if (r.numero() != null) entidade.setNumero(r.numero());
        if (r.reformadora() != null) entidade.setReformadora(r.reformadora());
        if (r.dataSaida() != null) entidade.setDataSaida(Conv.data(r.dataSaida(), "data_saida"));
        if (r.previsaoRetorno() != null) entidade.setPrevisaoRetorno(Conv.data(r.previsaoRetorno(), "previsao_retorno"));
        if (r.status() != null) entidade.setStatus(r.status());
        if (r.observacoes() != null) entidade.setObservacoes(r.observacoes());
        if (r.criadoPor() != null) entidade.setCriadoPor(r.criadoPor());
        if (r.criadoEm() != null) entidade.setCriadoEm(Conv.dataHora(r.criadoEm(), "criado_em"));
        if (r.retornadoEm() != null) entidade.setRetornadoEm(Conv.dataHora(r.retornadoEm(), "retornado_em"));
    }

    @Override
    protected RomaneioResponseDTO responder(Romaneio entidade) {
        return new RomaneioResponseDTO(entidade.getId(),
                entidade.getNumero(),
                entidade.getReformadora(),
                entidade.getDataSaida(),
                entidade.getPrevisaoRetorno(),
                entidade.getStatus(),
                entidade.getObservacoes(),
                entidade.getCriadoPor(),
                entidade.getCriadoEm(),
                entidade.getRetornadoEm());
    }

    @Override
    protected Long idDe(Romaneio entidade) {
        return entidade.getId();
    }

    @Override
    protected String resumo(Romaneio entidade) {
        return "Romaneio " + entidade.getId() + " - " + entidade.getNumero();
    }

    @Override
    protected void antesDeCriar(Romaneio entidade, RomaneioRequestDTO r, Sessao sessao) {
        if (entidade.getNumero() == null || entidade.getNumero().isBlank()) {
            entidade.setNumero(sequencias.proximo(entidade.getEmpresaId(), "ROM"));
        }

    }
}
