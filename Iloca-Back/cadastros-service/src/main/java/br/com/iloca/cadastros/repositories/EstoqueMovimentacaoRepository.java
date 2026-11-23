package br.com.iloca.cadastros.repositories;

import br.com.iloca.cadastros.common.estoquemovimentacao.EstoqueMovimentacao;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

import java.util.List;

@Repository
public interface EstoqueMovimentacaoRepository extends TenantRepository<EstoqueMovimentacao, Long> {

    List<EstoqueMovimentacao> findByEmpresaIdAndCodigoOrderByIdDesc(Long empresaId, String codigo);
}
