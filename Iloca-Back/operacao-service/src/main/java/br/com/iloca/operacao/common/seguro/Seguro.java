package br.com.iloca.operacao.common.seguro;

import br.com.iloca.shared.tenant.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "seguros")
@Getter
@Setter
@NoArgsConstructor
public class Seguro extends TenantEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Column(name = "placas", columnDefinition = "text")
    private String placas;

    @Column(name = "numero", length = 30)
    private String numero;

    @Column(name = "seguradora", length = 150)
    private String seguradora;

    @Column(name = "numero_apolice", length = 100)
    private String numeroApolice;

    @Column(name = "data_inicio")
    private LocalDate dataInicio;

    @Column(name = "data_fim")
    private LocalDate dataFim;

    @Column(name = "valor", precision = 14, scale = 2)
    private BigDecimal valor = new BigDecimal("0.00");

    @Column(name = "franquia", precision = 14, scale = 2)
    private BigDecimal franquia = new BigDecimal("0.00");

    @Column(name = "status", length = 50)
    private String status;

    @Column(name = "observacoes", columnDefinition = "text")
    private String observacoes;

    @Column(name = "criado_em")
    private LocalDateTime criadoEm = LocalDateTime.now();
}
