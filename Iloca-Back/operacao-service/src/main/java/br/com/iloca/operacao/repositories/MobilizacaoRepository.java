package br.com.iloca.operacao.repositories;

import br.com.iloca.operacao.common.mobilizacao.Mobilizacao;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

@Repository
public interface MobilizacaoRepository extends TenantRepository<Mobilizacao, Long> {}
