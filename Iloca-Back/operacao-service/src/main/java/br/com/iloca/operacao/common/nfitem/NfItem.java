package br.com.iloca.operacao.common.nfitem;

import br.com.iloca.shared.tenant.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;

@Entity
@Table(name = "nf_itens")
@Getter
@Setter
@NoArgsConstructor
public class NfItem extends TenantEntity {

    @Id
    @Column(name = "id")
    private String id;

    @Column(name = "nota_fiscal_id", length = 50, nullable = false)
    private String notaFiscalId;

    @Column(name = "descicao", length = 255, nullable = false)
    private String descicao;

    @Column(name = "quantidade")
    private Integer quantidade = 1;

    @Column(name = "valor", precision = 10, scale = 2)
    private BigDecimal valor = new BigDecimal("0.00");
}
