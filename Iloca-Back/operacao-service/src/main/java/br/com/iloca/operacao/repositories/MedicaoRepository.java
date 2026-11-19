package br.com.iloca.operacao.repositories;

import br.com.iloca.operacao.common.medicao.Medicao;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

@Repository
public interface MedicaoRepository extends TenantRepository<Medicao, Long> {}
