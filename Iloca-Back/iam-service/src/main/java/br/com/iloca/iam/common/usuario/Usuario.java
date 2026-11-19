package br.com.iloca.iam.common.usuario;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/** Usuário. empresa_id é nulo apenas para o SUPER_ADMIN (garantido também por CHECK no banco). */
@Entity
@Table(name = "usuarios")
@Getter
@Setter
@NoArgsConstructor
public class Usuario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "empresa_id", updatable = false)
    private Long empresaId;

    @Column(name = "nome", nullable = false, length = 150)
    private String nome;

    @Column(name = "login", nullable = false, length = 80)
    private String login;

    /** Hash BCrypt. Nunca devolvido pela API. */
    @Column(name = "senha", nullable = false, length = 100)
    private String senha;

    @Column(name = "perfil", nullable = false, length = 50)
    private String perfil;

    /** Lista JSON de chaves concedidas, ex.: ["clientes","clientes:editar"]. */
    @Column(name = "permissoes", columnDefinition = "text")
    private String permissoes;

    @Column(name = "ativo", nullable = false)
    private Boolean ativo = true;

    @Column(name = "senha_provisoria", nullable = false)
    private Boolean senhaProvisoria = false;

    @Column(name = "ultimo_acesso")
    private LocalDateTime ultimoAcesso;

    @Column(name = "criado_em", nullable = false)
    private LocalDateTime criadoEm = LocalDateTime.now();
}
