package br.com.iloca.iam.repositories;

import br.com.iloca.iam.common.empresa.PlanoPersonalizado;
import io.micronaut.data.annotation.Repository;
import io.micronaut.data.repository.CrudRepository;

import java.util.List;

@Repository
public interface PlanoPersonalizadoRepository extends CrudRepository<PlanoPersonalizado, Long> {

    List<PlanoPersonalizado> findAllOrderByNome();
}
