package br.com.iloca.auditoria.repositories;

import br.com.iloca.auditoria.common.auditoria.Auditoria;
import io.micronaut.data.annotation.Repository;
import io.micronaut.data.repository.CrudRepository;

import java.util.List;

@Repository
public interface AuditoriaRepository extends CrudRepository<Auditoria, Long> {

    List<Auditoria> findTop500ByEmpresaIdOrderByIdDesc(Long empresaId);

    List<Auditoria> findTop500OrderByIdDesc();
}
