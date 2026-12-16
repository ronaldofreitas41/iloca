package br.com.iloca.cadastros.repositories;

import br.com.iloca.cadastros.common.pneupendencia.PneuPendencia;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;
import java.util.List;

@Repository
public interface PneuPendenciaRepository extends TenantRepository<PneuPendencia, Long> {

    List<PneuPendencia> findByEmpresaIdAndOsId(Long empresaId, String osId);
}
