package br.com.iloca.cadastros.common.estoqueitem;

import br.com.iloca.shared.tenant.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "estoque")
@Getter
@Setter
@NoArgsConstructor
public class EstoqueItem extends TenantEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Column(name = "codigo", length = 50)
    private String codigo;

    @Column(name = "descricao", length = 255)
    private String descricao;

    @Column(name = "categoria", length = 100)
    private String categoria;

    @Column(name = "unidade", length = 20)
    private String unidade = "UN";

    @Column(name = "quantidade", precision = 14, scale = 3)
    private BigDecimal quantidade = new BigDecimal("0.000");

    @Column(name = "estoque_minimo", precision = 14, scale = 3)
    private BigDecimal estoqueMinimo = new BigDecimal("0.000");

    @Column(name = "custo_unitario", precision = 14, scale = 2)
    private BigDecimal custoUnitario = new BigDecimal("0.00");

    @Column(name = "localizacao", length = 150)
    private String localizacao;

    @Column(name = "ativo")
    private Boolean ativo = true;

    @Column(name = "criado_em")
    private LocalDateTime criadoEm = LocalDateTime.now();

    @Column(name = "atualizado_em")
    private LocalDateTime atualizadoEm = LocalDateTime.now();

    @Column(name = "tabela_venda", length = 45)
    private String tabelaVenda;

    @Column(name = "margem", length = 45)
    private String margem = "40";

    @Column(name = "margem_perda", length = 45)
    private String margemPerda = "0";

    @Column(name = "nf_num", length = 45)
    private String nfNum;

    @Column(name = "finalidade", length = 10)
    private String finalidade = "venda";

    @PreUpdate
    void tocarAtualizadoEm() {
        this.atualizadoEm = LocalDateTime.now();
    }
}
