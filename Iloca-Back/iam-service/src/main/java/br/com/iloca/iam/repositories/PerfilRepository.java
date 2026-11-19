package br.com.iloca.iam.repositories;

import br.com.iloca.iam.common.perfil.Perfil;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

import java.util.Optional;

@Repository
public interface PerfilRepository extends TenantRepository<Perfil, Long> {

    Optional<Perfil> findByEmpresaIdAndNome(Long empresaId, String nome);
}
