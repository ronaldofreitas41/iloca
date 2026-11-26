package br.com.iloca.iam.repositories;

import br.com.iloca.iam.auth.LoginTentativa;
import io.micronaut.data.annotation.Repository;
import io.micronaut.data.repository.CrudRepository;

import java.time.LocalDateTime;

@Repository
public interface LoginTentativaRepository extends CrudRepository<LoginTentativa, Long> {

    long countByLoginAndSucessoAndCriadoEmGreaterThan(String login, boolean sucesso, LocalDateTime desde);

    long countByIpAndSucessoAndCriadoEmGreaterThan(String ip, boolean sucesso, LocalDateTime desde);
}
