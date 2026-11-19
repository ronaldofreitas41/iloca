package br.com.iloca.iam.common.perfil;

import br.com.iloca.shared.tenant.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Modelo de permissões da empresa (ex.: FINANCEIRO, OPERACIONAL) que o ADMIN aplica aos usuários. */
@Entity
@Table(name = "perfis")
@Getter
@Setter
@NoArgsConstructor
public class Perfil extends TenantEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "nome", nullable = false, length = 50)
    private String nome;

    @Column(name = "descricao", length = 255)
    private String descricao;

    @Column(name = "permissoes", columnDefinition = "text")
    private String permissoes;
}
