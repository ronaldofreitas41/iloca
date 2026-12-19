package br.com.iloca.financeiro.common.despesa;

import br.com.iloca.shared.tenant.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "despesas")
@Getter
@Setter
@NoArgsConstructor
public class Despesa extends TenantEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Column(name = "valor_pago", precision = 14, scale = 2)
    private BigDecimal valorPago;

    @Column(name = "medicao_id")
    private Long medicaoId;

    @Column(name = "grupo_parcela", length = 40)
    private String grupoParcela;

    @Column(name = "parcela_num")
    private Integer parcelaNum;

    @Column(name = "parcela_total")
    private Integer parcelaTotal;

    @Column(name = "origem", length = 40)
    private String origem;

    @Column(name = "descricao", length = 255)
    private String descricao;

    @Column(name = "categoria", length = 100)
    private String categoria;

    @Column(name = "fornecedor", length = 150)
    private String fornecedor;

    @Column(name = "data_competencia")
    private LocalDate dataCompetencia;

    @Column(name = "data_vencimento")
    private LocalDate dataVencimento;

    @Column(name = "data_pagamento")
    private LocalDate dataPagamento;

    @Column(name = "valor", precision = 14, scale = 2)
    private BigDecimal valor = new BigDecimal("0.00");

    @Column(name = "status_disp", length = 50)
    private String statusDisp = "pendente";

    @Column(name = "observacoes", columnDefinition = "text")
    private String observacoes;

    @Column(name = "criado_em")
    private LocalDateTime criadoEm = LocalDateTime.now();

    @Column(name = "atualizado_em")
    private LocalDateTime atualizadoEm = LocalDateTime.now();

    @Column(name = "conta_banco_id", length = 100)
    private String contaBancoId;

    @Column(name = "conta_banco", length = 100)
    private String contaBanco;

    @Column(name = "placa", length = 45)
    private String placa;

    @Column(name = "antigo")
    private Boolean antigo = false;

    @Column(name = "num_desp", length = 50)
    private String numDesp;

    @Column(name = "os_id", length = 50)
    private String osId;

    @Column(name = "os_item_id", length = 50)
    private String osItemId;

    /** Divisão entre placas em JSON; quando existe, "placa" fica vazia. */
    @Column(name = "rateio", columnDefinition = "text")
    private String rateio;

    @PreUpdate
    void tocarAtualizadoEm() {
        this.atualizadoEm = LocalDateTime.now();
    }
}
