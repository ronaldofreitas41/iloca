package br.com.iloca.cadastros.services;

import br.com.iloca.shared.security.FuncaoPlano;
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

import br.com.iloca.cadastros.common.configuracao.ConsultasDTO;
import br.com.iloca.shared.security.Acao;
import io.micronaut.transaction.annotation.Transactional;

@Singleton
public class ConfiguracaoService extends CrudService<Configuracao, Long, ConfiguracaoRequestDTO, ConfiguracaoResponseDTO> {


    private static final String CHAVE_CONSULTAS = "consultas";

    private final ConfiguracaoRepository configuracoes;
    private final Auditor auditorConsultas;

    public ConfiguracaoService(ConfiguracaoRepository repository, Auditor auditor) {
        super(repository, auditor, "configuracoes");
        this.configuracoes = repository;
        this.auditorConsultas = auditor;

    }

    /** Os atalhos de Consultas aparecem no menu de todos da empresa: ler não exige permissão de Configurações. */
    @Transactional
    public ConsultasDTO consultas(Sessao sessao) {
        sessao.exigirFuncao(FuncaoPlano.CONSULTAS);
        return new ConsultasDTO(configuracoes.findByEmpresaIdAndChave(sessao.tenant(), CHAVE_CONSULTAS)
                .map(Configuracao::getValor).orElse(null));
    }

    @Transactional
    public ConsultasDTO salvarConsultas(Sessao sessao, ConsultasDTO r) {
        Long tenant = sessao.exigir("configuracoes", Acao.EDITAR);
        sessao.exigirFuncao(FuncaoPlano.CONSULTAS);
        if (r.valor() != null && r.valor().length() > 200_000) throw ApiException.invalido("O cadastro de consultas ficou grande demais.");
        Configuracao c = configuracoes.findByEmpresaIdAndChave(tenant, CHAVE_CONSULTAS).orElse(null);
        boolean nova = c == null;
        if (nova) {
            c = new Configuracao();
            c.setEmpresaId(tenant);
            c.setChave(CHAVE_CONSULTAS);
            c.setTipo("json");
        }
        c.setValor(r.valor());
        Configuracao salva = nova ? configuracoes.save(c) : configuracoes.update(c);
        auditorConsultas.registrar(sessao, nova ? "CRIAR" : "EDITAR", "configuracoes", salva.getId(), "Consultas");
        return new ConsultasDTO(salva.getValor());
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
