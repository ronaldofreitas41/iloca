package br.com.iloca.iam.repositories;

import br.com.iloca.iam.common.empresa.Empresa;
import io.micronaut.data.annotation.Repository;
import io.micronaut.data.repository.CrudRepository;

import java.util.List;

@Repository
public interface EmpresaRepository extends CrudRepository<Empresa, Long> {

    List<Empresa> findAllOrderByIdDesc();

    boolean existsByCnpj(String cnpj);

    boolean existsByCnpjAndIdNotEqual(String cnpj, Long id);
}
