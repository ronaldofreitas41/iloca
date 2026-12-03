package br.com.iloca.operacao.repositories;

import br.com.iloca.operacao.common.plano.PlanoExecucao;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

@Repository
public interface PlanoExecucaoRepository extends TenantRepository<PlanoExecucao, Long> {}
