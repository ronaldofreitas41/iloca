package br.com.iloca.financeiro.common.movimentacaobancaria;

import br.com.iloca.shared.tenant.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "movimentacoes_bancarias")
@Getter
@Setter
@NoArgsConstructor
public class MovimentacaoBancaria extends TenantEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Column(name = "saldo_anterior", precision = 14, scale = 2)
    private BigDecimal saldoAnterior;

    @Column(name = "saldo_novo", precision = 14, scale = 2)
    private BigDecimal saldoNovo;

    @Column(name = "ref_tipo", length = 30)
    private String refTipo;

    @Column(name = "ref_id", length = 60)
    private String refId;

    @Column(name = "data", nullable = false)
    private LocalDateTime data;

    @Column(name = "funcionario", length = 100)
    private String funcionario;

    @Column(name = "usuario", length = 45)
    private String usuario;

    @Column(name = "tipo", length = 45)
    private String tipo;

    @Column(name = "valor", precision = 14, scale = 2)
    private BigDecimal valor;

    @Column(name = "motivo", length = 255)
    private String motivo;

    @Column(name = "conta_id")
    private Long contaId;
}
