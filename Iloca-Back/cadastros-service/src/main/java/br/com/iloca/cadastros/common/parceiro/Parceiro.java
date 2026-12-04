package br.com.iloca.cadastros.common.parceiro;

import br.com.iloca.shared.tenant.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "parceiros")
@Getter
@Setter
@NoArgsConstructor
public class Parceiro extends TenantEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Column(name = "banco", length = 80)
    private String banco;

    @Column(name = "agencia", length = 20)
    private String agencia;

    @Column(name = "conta", length = 30)
    private String conta;

    @Column(name = "tipo_conta", length = 20)
    private String tipoConta;

    @Column(name = "titular", length = 150)
    private String titular;

    @Column(name = "documento_titular", length = 30)
    private String documentoTitular;

    @Column(name = "tipo_cadastro", length = 20)
    private String tipoCadastro;

    @Column(name = "nome", length = 150, nullable = false)
    private String nome;

    @Column(name = "cnpj", length = 30, nullable = false)
    private String cnpj;

    @Column(name = "email", length = 150)
    private String email;

    @Column(name = "telefone", length = 30)
    private String telefone;

    @Column(name = "endereco", length = 255)
    private String endereco;

    @Column(name = "cidade", length = 100)
    private String cidade;

    @Column(name = "estado", length = 2)
    private String estado;

    @Column(name = "cep", length = 10)
    private String cep;

    @Column(name = "observacoes", columnDefinition = "text")
    private String observacoes;

    @Column(name = "pix", length = 150)
    private String pix;

    /** Como a empresa compra deste fornecedor, separado por vírgula. */
    @Column(name = "formas_compra", length = 100)
    private String formasCompra;

    /** A empresa tem cadastro neste fornecedor? Vazio = não informado. */
    @Column(name = "empresa_cadastrada")
    private Boolean empresaCadastrada;
}
