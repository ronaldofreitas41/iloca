package br.com.iloca.financeiro.repositories;

import br.com.iloca.financeiro.common.contareceber.ContaReceber;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

import java.util.List;

@Repository
public interface ContaReceberRepository extends TenantRepository<ContaReceber, String> {

    /** Contas ligadas a uma inadimplência: a de origem e as parcelas negociadas. */
    List<ContaReceber> findByEmpresaIdAndPrejuizoId(Long empresaId, Long prejuizoId);

    List<ContaReceber> findByEmpresaIdAndVendaId(Long empresaId, String vendaId);
}
