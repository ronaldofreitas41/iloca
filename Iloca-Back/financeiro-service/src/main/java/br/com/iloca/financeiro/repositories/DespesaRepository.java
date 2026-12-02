package br.com.iloca.financeiro.repositories;

import br.com.iloca.financeiro.common.despesa.Despesa;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

@Repository
public interface DespesaRepository extends TenantRepository<Despesa, Long> {

    boolean existsByEmpresaIdAndOrigem(Long empresaId, String origem);
}
