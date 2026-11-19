package br.com.iloca.operacao.common.manutencao;

import br.com.iloca.shared.tenant.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "manutencoes")
@Getter
@Setter
@NoArgsConstructor
public class Manutencao extends TenantEntity {

    @Id
    @Column(name = "id")
    private String id;

    @Column(name = "pneus", columnDefinition = "text")
    private String pneus;

    @Column(name = "os_num", length = 50)
    private String osNum;

    @Column(name = "fin_status", length = 50)
    private String finStatus;

    @Column(name = "eq_id", length = 50)
    private String eqId;

    @Column(name = "eq_lbl", length = 100)
    private String eqLbl;

    @Column(name = "placa", length = 20)
    private String placa;

    @Column(name = "tipo", length = 50)
    private String tipo;

    @Column(name = "en")
    private LocalDate en;

    @Column(name = "sa")
    private LocalDate sa;

    @Column(name = "km", precision = 10, scale = 0)
    private BigDecimal km;

    @Column(name = "hr", precision = 10, scale = 0)
    private BigDecimal hr;

    @Column(name = "pkm", precision = 10, scale = 0)
    private BigDecimal pkm;

    @Column(name = "phr", precision = 10, scale = 0)
    private BigDecimal phr;

    @Column(name = "custo", length = 50)
    private String custo;

    @Column(name = "status", length = 50)
    private String status;

    @Column(name = "resp", length = 100)
    private String resp;

    @Column(name = "ob", columnDefinition = "text")
    private String ob;

    @Column(name = "lancs", columnDefinition = "text")
    private String lancs;

    @Column(name = "checklist", columnDefinition = "text")
    private String checklist;

    @Column(name = "fotos", columnDefinition = "text")
    private String fotos;
}
