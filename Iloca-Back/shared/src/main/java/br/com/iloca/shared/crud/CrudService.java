package br.com.iloca.shared.crud;

import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Acao;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.tenant.TenantEntity;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.transaction.annotation.Transactional;

import java.util.List;

/**
 * CRUD multiempresa. Regras garantidas aqui para todas as entidades:
 * - o tenant vem da sessão (JWT); o payload nunca define empresa_id;
 * - toda leitura/alteração/exclusão filtra por empresa_id (ID de outra empresa = 404);
 * - a permissão do módulo é validada em cada operação;
 * - cada escrita publica um evento de auditoria no Kafka.
 */
public abstract class CrudService<E extends TenantEntity, ID, REQ, RES> {

    private final TenantRepository<E, ID> repository;
    private final Auditor auditor;
    private final String recurso;

    protected CrudService(TenantRepository<E, ID> repository, Auditor auditor, String recurso) {
        this.repository = repository;
        this.auditor = auditor;
        this.recurso = recurso;
    }

    protected abstract E nova();

    /** Copia para a entidade apenas os campos informados (não nulos) no request. */
    protected abstract void aplicar(E entidade, REQ request);

    protected abstract RES responder(E entidade);

    protected abstract ID idDe(E entidade);

    /** Descrição curta do registro para a auditoria. */
    protected String resumo(E entidade) {
        return recurso + " " + idDe(entidade);
    }

    /** Validações de campos obrigatórios, ids, numeração automática e vínculos (executa dentro da transação). */
    protected void antesDeCriar(E entidade, REQ request, Sessao sessao) {}

    protected void antesDeAtualizar(E entidade, REQ request, Sessao sessao) {}

    protected void antesDeExcluir(E entidade, Sessao sessao) {}

    /**
     * Permissão extra além da do módulo (ex.: romaneio exige "pneus:romaneio"). Chamada em toda operação,
     * depois da checagem do módulo; recuse com {@link Sessao#exigirAcao}.
     */
    protected void exigirExtra(Sessao sessao, Acao acao) {}

    private Long exigir(Sessao sessao, Acao acao) {
        Long tenant = sessao.exigir(recurso, acao);
        exigirExtra(sessao, acao);
        return tenant;
    }

    @Transactional
    public List<RES> listar(Sessao sessao) {
        Long tenant = exigir(sessao, Acao.VER);
        return repository.findByEmpresaIdOrderByIdDesc(tenant).stream().map(this::responder).toList();
    }

    @Transactional
    public RES buscar(Sessao sessao, ID id) {
        return responder(carregar(exigir(sessao, Acao.VER), id));
    }

    @Transactional
    public RES criar(Sessao sessao, REQ request) {
        Long tenant = exigir(sessao, Acao.EDITAR);
        E entidade = nova();
        entidade.setEmpresaId(tenant);
        aplicar(entidade, request);
        antesDeCriar(entidade, request, sessao);
        E salva = repository.save(entidade);
        auditor.registrar(sessao, "CRIAR", recurso, idDe(salva), resumo(salva));
        return responder(salva);
    }

    @Transactional
    public RES atualizar(Sessao sessao, ID id, REQ request) {
        E entidade = carregar(exigir(sessao, Acao.EDITAR), id);
        aplicar(entidade, request);
        antesDeAtualizar(entidade, request, sessao);
        E salva = repository.update(entidade);
        auditor.registrar(sessao, "EDITAR", recurso, idDe(salva), resumo(salva));
        return responder(salva);
    }

    @Transactional
    public void excluir(Sessao sessao, ID id) {
        Long tenant = exigir(sessao, Acao.EXCLUIR);
        E entidade = carregar(tenant, id);
        antesDeExcluir(entidade, sessao);
        String resumo = resumo(entidade);
        repository.deleteByIdAndEmpresaId(id, tenant);
        auditor.registrar(sessao, "EXCLUIR", recurso, id, resumo);
    }

    /** Único ponto de leitura por id: sempre com o tenant. */
    protected E carregar(Long tenant, ID id) {
        return repository.findByIdAndEmpresaId(id, tenant)
                .orElseThrow(() -> ApiException.naoEncontrado("Registro não encontrado."));
    }

    protected String recurso() {
        return recurso;
    }
}
