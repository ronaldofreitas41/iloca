package br.com.iloca.cadastros.repositories;

import br.com.iloca.cadastros.common.estoquemovimentacao.EstoqueMovimentacao;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

@Repository
public interface EstoqueMovimentacaoRepository extends TenantRepository<EstoqueMovimentacao, Long> {}
