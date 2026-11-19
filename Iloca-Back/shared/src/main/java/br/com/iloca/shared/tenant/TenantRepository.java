package br.com.iloca.shared.tenant;

import io.micronaut.data.repository.GenericRepository;

import java.util.List;
import java.util.Optional;

/**
 * Repositório base: toda consulta exige o empresa_id. Não existe findById(id) sem tenant,
 * então manipular o ID na URL nunca devolve dado de outra empresa.
 */
public interface TenantRepository<E extends TenantEntity, ID> extends GenericRepository<E, ID> {

    List<E> findByEmpresaIdOrderByIdDesc(Long empresaId);

    Optional<E> findByIdAndEmpresaId(ID id, Long empresaId);

    E save(E entidade);

    E update(E entidade);

    void deleteByIdAndEmpresaId(ID id, Long empresaId);
}
