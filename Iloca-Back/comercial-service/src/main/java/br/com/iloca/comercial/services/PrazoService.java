package br.com.iloca.comercial.services;

import br.com.iloca.comercial.common.prazo.Prazo;
import br.com.iloca.comercial.common.prazo.PrazoRequestDTO;
import br.com.iloca.comercial.common.prazo.PrazoResponseDTO;
import br.com.iloca.comercial.repositories.PrazoRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;

@Singleton
public class PrazoService extends CrudService<Prazo, Long, PrazoRequestDTO, PrazoResponseDTO> {


    public PrazoService(PrazoRepository repository, Auditor auditor) {
        super(repository, auditor, "propostas");

    }

    @Override
    protected Prazo nova() {
        return new Prazo();
    }

    @Override
    protected void aplicar(Prazo entidade, PrazoRequestDTO r) {
        if (r.nome() != null) entidade.setNome(r.nome());
        if (r.quantidadeDias() != null) entidade.setQuantidadeDias(Conv.inteiro(r.quantidadeDias(), "quantidade_dias"));
        if (r.tipo() != null) entidade.setTipo(r.tipo());
        if (r.ativo() != null) entidade.setAtivo(Conv.bool(r.ativo()));
        if (r.criadoEm() != null) entidade.setCriadoEm(Conv.dataHora(r.criadoEm(), "criado_em"));
    }

    @Override
    protected PrazoResponseDTO responder(Prazo entidade) {
        return new PrazoResponseDTO(entidade.getId(),
                entidade.getNome(),
                entidade.getQuantidadeDias(),
                entidade.getTipo(),
                entidade.getAtivo(),
                entidade.getCriadoEm());
    }

    @Override
    protected Long idDe(Prazo entidade) {
        return entidade.getId();
    }

    @Override
    protected String resumo(Prazo entidade) {
        return "Prazo " + entidade.getId() + " - " + entidade.getNome();
    }

    @Override
    protected void antesDeCriar(Prazo entidade, PrazoRequestDTO r, Sessao sessao) {
        if (entidade.getNome() == null || entidade.getNome().isBlank()) throw ApiException.invalido("Informe o campo nome.");

    }
}
