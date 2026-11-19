package br.com.iloca.operacao.common.vendaitem;

import br.com.iloca.shared.tenant.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;

@Entity
@Table(name = "venda_itens")
@Getter
@Setter
@NoArgsConstructor
public class VendaItem extends TenantEntity {

    @Id
    @Column(name = "id")
    private String id;

    @Column(name = "venda_id", length = 20, nullable = false)
    private String vendaId;

    @Column(name = "descricao", length = 255)
    private String descricao;

    @Column(name = "quantidade", precision = 14, scale = 3)
    private BigDecimal quantidade = new BigDecimal("1.000");

    @Column(name = "valor", precision = 14, scale = 2)
    private BigDecimal valor = new BigDecimal("0.00");

    @Column(name = "tipo", length = 50)
    private String tipo;

    @Column(name = "fonte", length = 50)
    private String fonte;
}
