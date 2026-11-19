package br.com.iloca.comercial.services;

import br.com.iloca.comercial.common.tabelapreco.TabelaPreco;
import br.com.iloca.comercial.common.tabelapreco.TabelaPrecoRequestDTO;
import br.com.iloca.comercial.common.tabelapreco.TabelaPrecoResponseDTO;
import br.com.iloca.comercial.repositories.TabelaPrecoRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;

@Singleton
public class TabelaPrecoService extends CrudService<TabelaPreco, Long, TabelaPrecoRequestDTO, TabelaPrecoResponseDTO> {


    public TabelaPrecoService(TabelaPrecoRepository repository, Auditor auditor) {
        super(repository, auditor, "propostas");

    }

    @Override
    protected TabelaPreco nova() {
        return new TabelaPreco();
    }

    @Override
    protected void aplicar(TabelaPreco entidade, TabelaPrecoRequestDTO r) {
        if (r.nome() != null) entidade.setNome(r.nome());
        if (r.descricao() != null) entidade.setDescricao(r.descricao());
        if (r.valor() != null) entidade.setValor(Conv.decimal(r.valor(), "valor"));
        if (r.ativo() != null) entidade.setAtivo(Conv.bool(r.ativo()));
        if (r.criadoEm() != null) entidade.setCriadoEm(Conv.dataHora(r.criadoEm(), "criado_em"));
        if (r.atualizadoEm() != null) entidade.setAtualizadoEm(Conv.dataHora(r.atualizadoEm(), "atualizado_em"));
    }

    @Override
    protected TabelaPrecoResponseDTO responder(TabelaPreco entidade) {
        return new TabelaPrecoResponseDTO(entidade.getId(),
                entidade.getNome(),
                entidade.getDescricao(),
                entidade.getValor(),
                entidade.getAtivo(),
                entidade.getCriadoEm(),
                entidade.getAtualizadoEm());
    }

    @Override
    protected Long idDe(TabelaPreco entidade) {
        return entidade.getId();
    }

    @Override
    protected String resumo(TabelaPreco entidade) {
        return "TabelaPreco " + entidade.getId() + " - " + entidade.getNome();
    }

    @Override
    protected void antesDeCriar(TabelaPreco entidade, TabelaPrecoRequestDTO r, Sessao sessao) {
        if (entidade.getNome() == null || entidade.getNome().isBlank()) throw ApiException.invalido("Informe o campo nome.");

    }
}
