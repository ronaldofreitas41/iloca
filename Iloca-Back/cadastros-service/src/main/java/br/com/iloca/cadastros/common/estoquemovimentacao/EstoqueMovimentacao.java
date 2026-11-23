package br.com.iloca.cadastros.common.estoquemovimentacao;

import br.com.iloca.shared.tenant.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "estoque_movimentacoes")
@Getter
@Setter
@NoArgsConstructor
public class EstoqueMovimentacao extends TenantEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Column(name = "estoque_id", nullable = false)
    private Long estoqueId;

    @Column(name = "codigo", length = 50)
    private String codigo;

    @Column(name = "descricao", length = 255)
    private String descricao;

    @Column(name = "tipo", length = 20, nullable = false)
    private String tipo;

    @Column(name = "quantidade", precision = 14, scale = 3, nullable = false)
    private BigDecimal quantidade;

    @Column(name = "saldo_anterior", precision = 14, scale = 3, nullable = false)
    private BigDecimal saldoAnterior;

    @Column(name = "saldo_novo", precision = 14, scale = 3, nullable = false)
    private BigDecimal saldoNovo;

    @Column(name = "motivo", length = 255)
    private String motivo;

    @Column(name = "observacoes", columnDefinition = "text")
    private String observacoes;

    @Column(name = "origem", length = 30)
    private String origem;

    @Column(name = "usuario", length = 150)
    private String usuario;

    @Column(name = "custo_unitario", precision = 14, scale = 2)
    private BigDecimal custoUnitario;

    @Column(name = "fornecedor", length = 150)
    private String fornecedor;

    @Column(name = "criado_em")
    private LocalDateTime criadoEm = LocalDateTime.now();
}
