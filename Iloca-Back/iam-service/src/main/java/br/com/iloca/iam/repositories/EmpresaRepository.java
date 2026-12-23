package br.com.iloca.iam.repositories;

import br.com.iloca.iam.common.empresa.Empresa;
import io.micronaut.data.annotation.Repository;
import io.micronaut.data.repository.CrudRepository;

import java.util.List;

@Repository
public interface EmpresaRepository extends CrudRepository<Empresa, Long> {

    /** Clientes do sistema (sem as empresas secundárias deles). */
    List<Empresa> findByGrupoIdIsNullOrderByIdDesc();

    /** Empresas secundárias de um cliente. */
    List<Empresa> findByGrupoIdOrderById(Long grupoId);

    long countByPlano(String plano);

    boolean existsByCnpjAndGrupoIdIsNull(String cnpj);

    boolean existsByCnpjAndGrupoIdIsNullAndIdNotEqual(String cnpj, Long id);
}
