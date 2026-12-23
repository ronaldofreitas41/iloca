package br.com.iloca.cadastros.services;

import br.com.iloca.shared.security.FuncaoPlano;
import br.com.iloca.cadastros.common.pneupendencia.PneuPendencia;
import br.com.iloca.cadastros.common.pneupendencia.PneuPendenciaRequestDTO;
import br.com.iloca.cadastros.common.pneupendencia.PneuPendenciaResponseDTO;
import br.com.iloca.cadastros.repositories.PneuPendenciaRepository;
import br.com.iloca.cadastros.common.pneu.PneuRequestDTO;
import br.com.iloca.cadastros.common.pneu.PneuResponseDTO;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.security.Acao;
import io.micronaut.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;

@Singleton
public class PneuPendenciaService extends CrudService<PneuPendencia, Long, PneuPendenciaRequestDTO, PneuPendenciaResponseDTO> {


    private final PneuPendenciaRepository repository;
    private final PneuService pneus;

    public PneuPendenciaService(PneuPendenciaRepository repository, Auditor auditor, PneuService pneus) {
        super(repository, auditor, "pneus");
        this.repository = repository;
        this.pneus = pneus;
    }

    /** Cadastra o pneu que entrou e dá baixa na pendência, tudo ou nada. */
    @Transactional
    public PneuResponseDTO entrada(Sessao sessao, Long id, PneuRequestDTO pneu) {
        Long tenant = sessao.exigir(recurso(), Acao.EDITAR);
        exigirExtra(sessao, Acao.EDITAR);
        PneuPendencia pendencia = carregar(tenant, id);
        if (!"pendente".equals(pendencia.getStatus())) throw ApiException.invalido("Esta entrada já foi lançada.");
        PneuResponseDTO criado = pneus.criar(sessao, pneu);
        pendencia.setStatus("concluida");
        pendencia.setPneuEntradaId(criado.id());
        pendencia.setConcluidoEm(LocalDateTime.now());
        repository.update(pendencia);
        return criado;
    }

    /** Devolução de carcaças é uma função própria do plano, além do módulo pneus. */
    @Override
    protected void exigirExtra(Sessao sessao, Acao acao) {
        sessao.exigirFuncao(FuncaoPlano.CARCACAS);
    }

    @Override
    protected PneuPendencia nova() {
        return new PneuPendencia();
    }

    @Override
    protected void aplicar(PneuPendencia entidade, PneuPendenciaRequestDTO r) {
        if (r.osId() != null) entidade.setOsId(r.osId());
        if (r.osNum() != null) entidade.setOsNum(r.osNum());
        if (r.placa() != null) entidade.setPlaca(r.placa());
        if (r.pneuSaidaId() != null) entidade.setPneuSaidaId(r.pneuSaidaId());
        if (r.status() != null) entidade.setStatus(r.status());
        if (r.pneuEntradaId() != null) entidade.setPneuEntradaId(r.pneuEntradaId());
        if (r.criadoEm() != null) entidade.setCriadoEm(Conv.dataHora(r.criadoEm(), "criado_em"));
        if (r.concluidoEm() != null) entidade.setConcluidoEm(Conv.dataHora(r.concluidoEm(), "concluido_em"));
    }

    @Override
    protected PneuPendenciaResponseDTO responder(PneuPendencia entidade) {
        return new PneuPendenciaResponseDTO(entidade.getId(),
                entidade.getOsId(),
                entidade.getOsNum(),
                entidade.getPlaca(),
                entidade.getPneuSaidaId(),
                entidade.getStatus(),
                entidade.getPneuEntradaId(),
                entidade.getCriadoEm(),
                entidade.getConcluidoEm());
    }

    @Override
    protected Long idDe(PneuPendencia entidade) {
        return entidade.getId();
    }

    @Override
    protected String resumo(PneuPendencia entidade) {
        return "PneuPendencia " + entidade.getId() + " - " + entidade.getPlaca();
    }

    @Override
    protected void antesDeCriar(PneuPendencia entidade, PneuPendenciaRequestDTO r, Sessao sessao) {


    }
}
