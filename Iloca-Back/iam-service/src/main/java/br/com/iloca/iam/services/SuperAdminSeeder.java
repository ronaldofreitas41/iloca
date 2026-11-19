package br.com.iloca.iam.services;

import br.com.iloca.iam.auth.Senhas;
import br.com.iloca.iam.common.usuario.Usuario;
import br.com.iloca.iam.repositories.UsuarioRepository;
import br.com.iloca.shared.security.Perfis;
import io.micronaut.context.annotation.Value;
import io.micronaut.context.event.StartupEvent;
import io.micronaut.runtime.event.annotation.EventListener;
import io.micronaut.transaction.annotation.Transactional;
import jakarta.inject.Singleton;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/** Cria o SUPER_ADMIN inicial uma única vez. Login e senha vêm do ambiente; nada fica no código. */
@Singleton
public class SuperAdminSeeder {

    private static final Logger LOG = LoggerFactory.getLogger(SuperAdminSeeder.class);

    private final UsuarioRepository usuarios;
    private final String login;
    private final String senha;

    public SuperAdminSeeder(UsuarioRepository usuarios,
                            @Value("${iloca.super-admin.login:ronaldo}") String login,
                            @Value("${iloca.super-admin.password:}") String senha) {
        this.usuarios = usuarios;
        this.login = login;
        this.senha = senha;
    }

    @EventListener
    @Transactional
    public void aoIniciar(StartupEvent evento) {
        if (usuarios.existsByPerfil(Perfis.SUPER_ADMIN)) return;
        if (senha == null || senha.isBlank()) {
            LOG.warn("Nenhum SUPER_ADMIN existe e SUPER_ADMIN_PASSWORD não foi definida: o usuário inicial NÃO foi criado.");
            return;
        }
        Usuario u = new Usuario();
        u.setNome("Super Administrador");
        u.setLogin(login);
        u.setSenha(Senhas.hash(senha));
        u.setPerfil(Perfis.SUPER_ADMIN);
        u.setSenhaProvisoria(true); // deve ser trocada no primeiro acesso
        usuarios.save(u);
        LOG.info("SUPER_ADMIN '{}' criado. Troque a senha inicial.", login);
    }
}
