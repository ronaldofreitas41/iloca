package br.com.iloca.iam.common.empresa;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/** Plano criado pelo SUPER_ADMIN, ao lado dos planos de tabela (PlanoAssinatura). */
@Entity
@Table(name = "planos_personalizados")
@Getter
@Setter
@NoArgsConstructor
public class PlanoPersonalizado {

    /** Prefixo do id gravado em empresas.plano: nunca se confunde com um plano de tabela. */
    public static final String PREFIXO = "custom-";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "nome", nullable = false, length = 60)
    private String nome;

    /** Nulo = combinado caso a caso. */
    @Column(name = "usuarios_inclusos")
    private Integer usuariosInclusos;

    /** JSON com os ids das funções liberadas. */
    @Column(name = "funcoes", nullable = false, columnDefinition = "text")
    private String funcoes;

    @Column(name = "criado_em", nullable = false)
    private LocalDateTime criadoEm = LocalDateTime.now();

    @Column(name = "atualizado_em", nullable = false)
    private LocalDateTime atualizadoEm = LocalDateTime.now();

    @PreUpdate
    void tocar() {
        this.atualizadoEm = LocalDateTime.now();
    }

    public String codigo() { return PREFIXO + id; }
}
