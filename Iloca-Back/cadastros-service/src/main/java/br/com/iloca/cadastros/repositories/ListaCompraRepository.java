package br.com.iloca.cadastros.repositories;

import br.com.iloca.cadastros.common.listacompra.ListaCompra;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

@Repository
public interface ListaCompraRepository extends TenantRepository<ListaCompra, Long> {}
