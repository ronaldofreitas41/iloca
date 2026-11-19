package br.com.iloca.operacao.repositories;

import br.com.iloca.operacao.common.manutencao.Manutencao;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

@Repository
public interface ManutencaoRepository extends TenantRepository<Manutencao, String> {}
