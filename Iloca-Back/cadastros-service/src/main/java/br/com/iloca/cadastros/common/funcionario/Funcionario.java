package br.com.iloca.cadastros.common.funcionario;

import br.com.iloca.shared.tenant.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "funcionarios")
@Getter
@Setter
@NoArgsConstructor
public class Funcionario extends TenantEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Column(name = "nome", length = 150, nullable = false)
    private String nome;

    @Column(name = "cpf", length = 20)
    private String cpf;

    @Column(name = "rg", length = 20)
    private String rg;

    @Column(name = "cnh", length = 20)
    private String cnh;

    @Column(name = "cnh_validade")
    private LocalDate cnhValidade;

    @Column(name = "endereco", length = 255)
    private String endereco;

    @Column(name = "cargo", length = 100)
    private String cargo;

    @Column(name = "telefone", length = 30)
    private String telefone;

    @Column(name = "nascimento")
    private LocalDate nascimento;

    @Column(name = "emergencia_nome", length = 150)
    private String emergenciaNome;

    @Column(name = "emergencia_tel", length = 30)
    private String emergenciaTel;

    @Column(name = "clt_num", length = 50)
    private String cltNum;

    @Column(name = "pis", length = 50)
    private String pis;

    @Column(name = "admissao")
    private LocalDate admissao;

    @Column(name = "salario", precision = 14, scale = 2)
    private BigDecimal salario = new BigDecimal("0.00");

    @Column(name = "beneficio", precision = 14, scale = 2)
    private BigDecimal beneficio = new BigDecimal("0.00");

    @Column(name = "seguro_valor", precision = 14, scale = 2)
    private BigDecimal seguroValor = new BigDecimal("0.00");

    @Column(name = "seguro_vig")
    private LocalDate seguroVig;

    @Column(name = "seguro_seguradora", length = 150)
    private String seguroSeguradora;

    @Column(name = "fotos", columnDefinition = "text")
    private String fotos;

    @Column(name = "arqs", columnDefinition = "text")
    private String arqs;

    @Column(name = "observacao", columnDefinition = "text")
    private String observacao;

    @Column(name = "criado_em")
    private LocalDateTime criadoEm = LocalDateTime.now();

    @Column(name = "atualizado_em")
    private LocalDateTime atualizadoEm = LocalDateTime.now();

    @PreUpdate
    void tocarAtualizadoEm() {
        this.atualizadoEm = LocalDateTime.now();
    }
}
