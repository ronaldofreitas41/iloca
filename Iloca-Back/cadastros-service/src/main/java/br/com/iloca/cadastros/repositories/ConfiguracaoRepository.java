package br.com.iloca.cadastros.repositories;

import br.com.iloca.cadastros.common.configuracao.Configuracao;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

@Repository
public interface ConfiguracaoRepository extends TenantRepository<Configuracao, Long> {

    java.util.Optional<Configuracao> findByEmpresaIdAndChave(Long empresaId, String chave);
}
