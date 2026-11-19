package br.com.iloca.comercial.common.contratoequipamento;

import br.com.iloca.shared.tenant.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;

@Entity
@Table(name = "contrato_equipamentos")
@Getter
@Setter
@NoArgsConstructor
public class ContratoEquipamento extends TenantEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Column(name = "contrato_id", nullable = false)
    private Long contratoId;

    @Column(name = "equipamento_id")
    private Long equipamentoId;

    @Column(name = "origem", length = 10)
    private String origem = "manual";

    @Column(name = "placa", length = 20)
    private String placa;

    @Column(name = "modelo", length = 150)
    private String modelo;

    @Column(name = "tipo", length = 150)
    private String tipo;

    @Column(name = "valor", precision = 15, scale = 2)
    private BigDecimal valor = new BigDecimal("0");

    @Column(name = "horas", precision = 10, scale = 2)
    private BigDecimal horas = new BigDecimal("0");

    @Column(name = "cobranca", length = 10)
    private String cobranca;

    @Column(name = "valor_hora", precision = 15, scale = 2)
    private BigDecimal valorHora = new BigDecimal("0");

    @Column(name = "turno")
    private Integer turno;
}
