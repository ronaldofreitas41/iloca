package br.com.iloca.financeiro.common.contabancaria;

import br.com.iloca.shared.tenant.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "contas_bancarias")
@Getter
@Setter
@NoArgsConstructor
public class ContaBancaria extends TenantEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Column(name = "banco", length = 100)
    private String banco;

    @Column(name = "nome", length = 100)
    private String nome;

    @Column(name = "conta", length = 50)
    private String conta;

    @Column(name = "tipo", length = 50)
    private String tipo;

    @Column(name = "saldo", precision = 14, scale = 2)
    private BigDecimal saldo = new BigDecimal("0.00");

    @Column(name = "saldo_polpanca", precision = 14, scale = 2)
    private BigDecimal saldoPolpanca = new BigDecimal("0.00");

    @Column(name = "fluxo")
    private Integer fluxo = 1;

    @Column(name = "criado_em")
    private LocalDateTime criadoEm = LocalDateTime.now();

    @Column(name = "atualizado_em")
    private LocalDateTime atualizadoEm = LocalDateTime.now();

    @Column(name = "agencia", length = 45)
    private String agencia;

    @PreUpdate
    void tocarAtualizadoEm() {
        this.atualizadoEm = LocalDateTime.now();
    }
}
