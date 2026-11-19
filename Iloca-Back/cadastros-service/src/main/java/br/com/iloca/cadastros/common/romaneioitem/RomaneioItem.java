package br.com.iloca.cadastros.common.romaneioitem;

import br.com.iloca.shared.tenant.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;

@Entity
@Table(name = "romaneio_itens")
@Getter
@Setter
@NoArgsConstructor
public class RomaneioItem extends TenantEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Column(name = "romaneio_id", nullable = false)
    private Long romaneioId;

    @Column(name = "pneu_id", length = 50, nullable = false)
    private String pneuId;

    @Column(name = "resultado", length = 20)
    private String resultado;

    @Column(name = "pct_borracha")
    private Integer pctBorracha;

    @Column(name = "valor_reforma", precision = 14, scale = 2)
    private BigDecimal valorReforma;

    @Column(name = "observacao", length = 255)
    private String observacao;
}
