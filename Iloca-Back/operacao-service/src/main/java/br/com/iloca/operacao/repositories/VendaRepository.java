package br.com.iloca.operacao.repositories;

import br.com.iloca.operacao.common.venda.Venda;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

@Repository
public interface VendaRepository extends TenantRepository<Venda, String> {}
