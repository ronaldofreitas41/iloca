package br.com.iloca.financeiro.common.ajudamotorista;

import br.com.iloca.shared.tenant.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "ajudas_motorista")
@Getter
@Setter
@NoArgsConstructor
public class AjudaMotorista extends TenantEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Column(name = "numero", length = 30)
    private String numero;

    @Column(name = "pix", length = 150)
    private String pix;

    @Column(name = "agencia", length = 30)
    private String agencia;

    @Column(name = "conta", length = 50)
    private String conta;

    @Column(name = "valor", precision = 14, scale = 2)
    private BigDecimal valor = new BigDecimal("0.00");

    @Column(name = "observacoes", columnDefinition = "text")
    private String observacoes;

    @Column(name = "criado_em")
    private LocalDateTime criadoEm = LocalDateTime.now();

    @Column(name = "confirma_user", length = 100)
    private String confirmaUser;

    @Column(name = "empresa", length = 100)
    private String empresa;

    @Column(name = "motorista", length = 100)
    private String motorista;

    @Column(name = "telefone", length = 20)
    private String telefone;

    @Column(name = "data")
    private LocalDateTime data;

    @Column(name = "forma_pagamento", length = 45)
    private String formaPagamento;

    @Column(name = "placa", length = 12)
    private String placa;

    @Column(name = "despesa_id")
    private Long despesaId;

    @Column(name = "meses_tratados")
    private String mesesTratados;

    @Column(name = "recorrente")
    private Integer recorrente;

    /** Inativa sai da lista principal e não gera pendência mensal. */
    @Column(name = "ativo", nullable = false)
    private Boolean ativo = true;

    /** "motorista" ou "corretor": cada um tem a sua permissão. */
    @Column(name = "tipo", length = 20)
    private String tipo = "motorista";
}
