package br.com.iloca.operacao.common.revisao;

import br.com.iloca.shared.tenant.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "revisoes")
@Getter
@Setter
@NoArgsConstructor
public class Revisao extends TenantEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Column(name = "equipamento_id")
    private Long equipamentoId;

    @Column(name = "tipo", length = 100)
    private String tipo;

    @Column(name = "km_atual", precision = 12, scale = 2)
    private BigDecimal kmAtual;

    @Column(name = "km_proxima", precision = 12, scale = 2)
    private BigDecimal kmProxima;

    @Column(name = "horas_atual", precision = 12, scale = 2)
    private BigDecimal horasAtual;

    @Column(name = "horas_proxima", precision = 12, scale = 2)
    private BigDecimal horasProxima;

    @Column(name = "data_realizacao")
    private LocalDate dataRealizacao;

    @Column(name = "data_proxima")
    private LocalDate dataProxima;

    @Column(name = "status", length = 50)
    private String status;

    @Column(name = "observacoes", columnDefinition = "text")
    private String observacoes;

    @Column(name = "criado_em")
    private LocalDateTime criadoEm = LocalDateTime.now();
}
