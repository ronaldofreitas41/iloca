package br.com.iloca.alertas.services;

import br.com.iloca.alertas.common.pendenciamanual.PendenciaManual;
import br.com.iloca.alertas.common.pendenciamanual.PendenciaManualRequestDTO;
import br.com.iloca.alertas.common.pendenciamanual.PendenciaManualResponseDTO;
import br.com.iloca.alertas.repositories.PendenciaManualRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;

@Singleton
public class PendenciaManualService extends CrudService<PendenciaManual, Long, PendenciaManualRequestDTO, PendenciaManualResponseDTO> {


    public PendenciaManualService(PendenciaManualRepository repository, Auditor auditor) {
        super(repository, auditor, "pendencias");

    }

    @Override
    protected PendenciaManual nova() {
        return new PendenciaManual();
    }

    @Override
    protected void aplicar(PendenciaManual entidade, PendenciaManualRequestDTO r) {
        if (r.foto() != null) entidade.definirFoto(r.foto());
        if (r.titulo() != null) entidade.setTitulo(r.titulo());
        if (r.descricao() != null) entidade.setDescricao(r.descricao());
        if (r.vencimento() != null) entidade.setVencimento(Conv.data(r.vencimento(), "vencimento"));
        if (r.responsavel() != null) entidade.setResponsavel(r.responsavel());
        if (r.status() != null) entidade.setStatus(r.status());
        if (r.criadoPor() != null) entidade.setCriadoPor(r.criadoPor());
        if (r.criadoEm() != null) entidade.setCriadoEm(Conv.dataHora(r.criadoEm(), "criado_em"));
        if (r.concluidoPor() != null) entidade.setConcluidoPor(r.concluidoPor());
        if (r.concluidoEm() != null) entidade.setConcluidoEm(Conv.dataHora(r.concluidoEm(), "concluido_em"));
        if (r.remarcacoes() != null) entidade.setRemarcacoes(Conv.inteiro(r.remarcacoes(), "remarcacoes"));
        if (r.remarcadaEm() != null) entidade.setRemarcadaEm(Conv.dataHora(r.remarcadaEm(), "remarcada_em"));
    }

    @Override
    protected PendenciaManualResponseDTO responder(PendenciaManual entidade) {
        return new PendenciaManualResponseDTO(entidade.getId(),
                entidade.getTitulo(),
                entidade.getDescricao(),
                entidade.getVencimento(),
                entidade.getResponsavel(),
                entidade.getStatus(),
                entidade.getCriadoPor(),
                entidade.getCriadoEm(),
                entidade.getConcluidoPor(),
                entidade.getConcluidoEm(),
                entidade.getRemarcacoes(),
                entidade.getRemarcadaEm(),
                entidade.getFoto());
    }

    @Override
    protected Long idDe(PendenciaManual entidade) {
        return entidade.getId();
    }

    @Override
    protected String resumo(PendenciaManual entidade) {
        return "PendenciaManual " + entidade.getId() + " - " + entidade.getTitulo();
    }

    @Override
    protected void antesDeCriar(PendenciaManual entidade, PendenciaManualRequestDTO r, Sessao sessao) {
        if (entidade.getTitulo() == null || entidade.getTitulo().isBlank()) throw ApiException.invalido("Informe o campo titulo.");

    }
}
