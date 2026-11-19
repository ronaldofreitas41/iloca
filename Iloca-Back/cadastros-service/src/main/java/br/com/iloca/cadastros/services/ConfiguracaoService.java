package br.com.iloca.cadastros.services;

import br.com.iloca.cadastros.common.configuracao.Configuracao;
import br.com.iloca.cadastros.common.configuracao.ConfiguracaoRequestDTO;
import br.com.iloca.cadastros.common.configuracao.ConfiguracaoResponseDTO;
import br.com.iloca.cadastros.repositories.ConfiguracaoRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;

@Singleton
public class ConfiguracaoService extends CrudService<Configuracao, Long, ConfiguracaoRequestDTO, ConfiguracaoResponseDTO> {


    public ConfiguracaoService(ConfiguracaoRepository repository, Auditor auditor) {
        super(repository, auditor, "configuracoes");

    }

    @Override
    protected Configuracao nova() {
        return new Configuracao();
    }

    @Override
    protected void aplicar(Configuracao entidade, ConfiguracaoRequestDTO r) {
        if (r.chave() != null) entidade.setChave(r.chave());
        if (r.valor() != null) entidade.setValor(r.valor());
        if (r.tipo() != null) entidade.setTipo(r.tipo());
        if (r.criadoEm() != null) entidade.setCriadoEm(Conv.dataHora(r.criadoEm(), "criado_em"));
        if (r.atualizadoEm() != null) entidade.setAtualizadoEm(Conv.dataHora(r.atualizadoEm(), "atualizado_em"));
    }

    @Override
    protected ConfiguracaoResponseDTO responder(Configuracao entidade) {
        return new ConfiguracaoResponseDTO(entidade.getId(),
                entidade.getChave(),
                entidade.getValor(),
                entidade.getTipo(),
                entidade.getCriadoEm(),
                entidade.getAtualizadoEm());
    }

    @Override
    protected Long idDe(Configuracao entidade) {
        return entidade.getId();
    }

    @Override
    protected void antesDeCriar(Configuracao entidade, ConfiguracaoRequestDTO r, Sessao sessao) {
        if (entidade.getChave() == null || entidade.getChave().isBlank()) throw ApiException.invalido("Informe o campo chave.");

    }
}
