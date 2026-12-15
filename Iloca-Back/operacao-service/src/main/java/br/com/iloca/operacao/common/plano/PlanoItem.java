package br.com.iloca.operacao.common.plano;

import br.com.iloca.shared.tenant.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;
import java.time.LocalDateTime;

/** Item do plano de um veículo (ex.: óleo da transmissão a cada X km). base_* é a leitura inicial. */
@Entity
@Table(name = "plano_itens")
@Getter
@Setter
@NoArgsConstructor
public class PlanoItem extends TenantEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Column(name = "equipamento_id", nullable = false)
    private Long equipamentoId;

    @Column(name = "nome", length = 120, nullable = false)
    private String nome;

    @Column(name = "intervalo_km", precision = 12, scale = 2)
    private BigDecimal intervaloKm;

    @Column(name = "intervalo_hr", precision = 12, scale = 2)
    private BigDecimal intervaloHr;

    @Column(name = "base_km", precision = 12, scale = 2)
    private BigDecimal baseKm;

    @Column(name = "base_hr", precision = 12, scale = 2)
    private BigDecimal baseHr;

    /** Aviso adiado até esta data (não vale para a revisão preventiva). */
    @Column(name = "adiado_ate")
    private java.time.LocalDate adiadoAte;

    @Column(name = "adiado_por", length = 150)
    private String adiadoPor;

    @Column(name = "adiado_em")
    private LocalDateTime adiadoEm;

    @Column(name = "criado_em")
    private LocalDateTime criadoEm = LocalDateTime.now();
}
