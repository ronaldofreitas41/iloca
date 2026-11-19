package br.com.iloca.operacao.services;

import br.com.iloca.operacao.common.tratativa.Tratativa;
import br.com.iloca.operacao.common.tratativa.TratativaRequestDTO;
import br.com.iloca.operacao.common.tratativa.TratativaResponseDTO;
import br.com.iloca.operacao.repositories.TratativaRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;

@Singleton
public class TratativaService extends CrudService<Tratativa, Long, TratativaRequestDTO, TratativaResponseDTO> {


    public TratativaService(TratativaRepository repository, Auditor auditor) {
        super(repository, auditor, "tratativas");

    }

    @Override
    protected Tratativa nova() {
        return new Tratativa();
    }

    @Override
    protected void aplicar(Tratativa entidade, TratativaRequestDTO r) {
        if (r.usuarioId() != null) entidade.setUsuarioId(r.usuarioId());
        if (r.titulo() != null) entidade.setTitulo(r.titulo());
        if (r.descricao() != null) entidade.setDescricao(r.descricao());
        if (r.responsavel() != null) entidade.setResponsavel(r.responsavel());
        if (r.prazo() != null) entidade.setPrazo(Conv.data(r.prazo(), "prazo"));
        if (r.status() != null) entidade.setStatus(r.status());
        if (r.criadoEm() != null) entidade.setCriadoEm(Conv.dataHora(r.criadoEm(), "criado_em"));
        if (r.atualizadoEm() != null) entidade.setAtualizadoEm(Conv.dataHora(r.atualizadoEm(), "atualizado_em"));
    }

    @Override
    protected TratativaResponseDTO responder(Tratativa entidade) {
        return new TratativaResponseDTO(entidade.getId(),
                entidade.getUsuarioId(),
                entidade.getTitulo(),
                entidade.getDescricao(),
                entidade.getResponsavel(),
                entidade.getPrazo(),
                entidade.getStatus(),
                entidade.getCriadoEm(),
                entidade.getAtualizadoEm());
    }

    @Override
    protected Long idDe(Tratativa entidade) {
        return entidade.getId();
    }

    @Override
    protected String resumo(Tratativa entidade) {
        return "Tratativa " + entidade.getId() + " - " + entidade.getTitulo();
    }

    @Override
    protected void antesDeCriar(Tratativa entidade, TratativaRequestDTO r, Sessao sessao) {


    }
}
