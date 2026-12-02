package br.com.iloca.cadastros.repositories;

import br.com.iloca.cadastros.common.equipamentofoto.EquipamentoFoto;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

@Repository
public interface EquipamentoFotoRepository extends TenantRepository<EquipamentoFoto, Long> {

    java.util.List<EquipamentoFoto> findByEmpresaIdAndEquipamentoId(Long empresaId, Long equipamentoId);
}
