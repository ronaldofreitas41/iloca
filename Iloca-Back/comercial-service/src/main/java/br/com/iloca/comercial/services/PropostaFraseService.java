package br.com.iloca.comercial.services;

import br.com.iloca.comercial.common.propostafrase.PropostaFrase;
import br.com.iloca.comercial.common.propostafrase.PropostaFraseRequestDTO;
import br.com.iloca.comercial.common.propostafrase.PropostaFraseResponseDTO;
import br.com.iloca.comercial.repositories.PropostaFraseRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Acao;
import br.com.iloca.shared.security.AcoesPermissao;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;

@Singleton
public class PropostaFraseService extends CrudService<PropostaFrase, Long, PropostaFraseRequestDTO, PropostaFraseResponseDTO> {


    public PropostaFraseService(PropostaFraseRepository repository, Auditor auditor) {
        super(repository, auditor, "propostas");

    }

    /** Ver as frases salvas é livre a quem acessa propostas; salvar ou excluir exige "propostas:dizeres". */
    @Override
    protected void exigirExtra(Sessao sessao, Acao acao) {
        if (acao != Acao.VER) sessao.exigirAcao(AcoesPermissao.PROPOSTAS_DIZERES, "alterar os dizeres salvos das propostas");
    }

    @Override
    protected PropostaFrase nova() {
        return new PropostaFrase();
    }

    @Override
    protected void aplicar(PropostaFrase entidade, PropostaFraseRequestDTO r) {
        if (r.grupo() != null) entidade.setGrupo(r.grupo());
        if (r.texto() != null) entidade.setTexto(r.texto());
        if (r.criadoPor() != null) entidade.setCriadoPor(r.criadoPor());
        if (r.criadoEm() != null) entidade.setCriadoEm(Conv.dataHora(r.criadoEm(), "criado_em"));
    }

    @Override
    protected PropostaFraseResponseDTO responder(PropostaFrase entidade) {
        return new PropostaFraseResponseDTO(entidade.getId(),
                entidade.getGrupo(),
                entidade.getTexto(),
                entidade.getCriadoPor(),
                entidade.getCriadoEm());
    }

    @Override
    protected Long idDe(PropostaFrase entidade) {
        return entidade.getId();
    }

    @Override
    protected void antesDeCriar(PropostaFrase entidade, PropostaFraseRequestDTO r, Sessao sessao) {
        if (entidade.getGrupo() == null || entidade.getGrupo().isBlank()) throw ApiException.invalido("Informe o campo grupo.");
        if (entidade.getTexto() == null || entidade.getTexto().isBlank()) throw ApiException.invalido("Informe o campo texto.");

    }
}
