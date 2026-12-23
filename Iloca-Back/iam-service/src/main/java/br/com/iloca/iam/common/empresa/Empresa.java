package br.com.iloca.iam.common.empresa;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Sem grupo_id: cliente do sistema (tenant), gerenciado pelo SUPER_ADMIN; é a empresa principal do próprio grupo.
 * Com grupo_id: empresa secundária daquele cliente, sem usuários, usada para emitir propostas.
 */
@Entity
@Table(name = "empresas")
@Getter
@Setter
@NoArgsConstructor
public class Empresa {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "grupo_id")
    private Long grupoId;

    @Column(name = "nome", nullable = false, length = 150)
    private String nome;

    @Column(name = "razao_social", length = 200)
    private String razaoSocial;

    @Column(name = "cpf", length = 20)
    private String cpf;

    @Column(name = "cnpj", length = 20)
    private String cnpj;

    @Column(name = "inscricao_estadual", length = 30)
    private String inscricaoEstadual;

    @Column(name = "telefone", length = 30)
    private String telefone;

    @Column(name = "email", length = 150)
    private String email;

    @Column(name = "endereco", length = 255)
    private String endereco;

    @Column(name = "cidade", length = 100)
    private String cidade;

    @Column(name = "estado", length = 2)
    private String estado;

    @Column(name = "cep", length = 10)
    private String cep;

    @Column(name = "ativo", nullable = false)
    private Boolean ativo = true;

    /** Máximo de usuários da empresa (inclui o ADMIN). Nulo = sem limite (empresas antigas). */
    @Column(name = "max_usuarios")
    private Integer maxUsuarios;

    /** Vencimento do pagamento ou do teste grátis (ver tipoVencimento). Nulo = sem vencimento. */
    @Column(name = "data_vencimento")
    private LocalDate dataVencimento;

    /** "pagamento" ou "teste_gratis". */
    @Column(name = "tipo_vencimento", length = 20)
    private String tipoVencimento;

    /** Id do PlanoAssinatura ou "custom-<id>" de um PlanoPersonalizado. Nulo = sem plano definido (empresas antigas): acesso a tudo. */
    @Column(name = "plano", length = 30)
    private String plano;

    /** JSON com os ids das funções liberadas, quando diferem do padrão do plano. Nulo = segue o plano. */
    @Column(name = "plano_funcoes", columnDefinition = "text")
    private String planoFuncoes;

    @Column(name = "logo", columnDefinition = "text")
    private String logo;

    @Column(name = "cor_primaria", length = 9)
    private String corPrimaria;

    @Column(name = "cor_secundaria", length = 9)
    private String corSecundaria;

    /** Cor do texto do rodapé dos PDFs (contraste com a cor secundária, que é o fundo do rodapé). */
    @Column(name = "cor_texto_rodape", length = 9)
    private String corTextoRodape;

    @Column(name = "criado_em", nullable = false)
    private LocalDateTime criadoEm = LocalDateTime.now();

    @Column(name = "atualizado_em", nullable = false)
    private LocalDateTime atualizadoEm = LocalDateTime.now();

    @PreUpdate
    void tocar() {
        this.atualizadoEm = LocalDateTime.now();
    }
}
