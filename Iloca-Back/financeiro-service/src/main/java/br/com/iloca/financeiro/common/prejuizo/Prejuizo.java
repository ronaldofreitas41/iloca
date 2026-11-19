package br.com.iloca.financeiro.common.prejuizo;

import br.com.iloca.shared.tenant.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "prejuizos")
@Getter
@Setter
@NoArgsConstructor
public class Prejuizo extends TenantEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Column(name = "conta_receber_id", length = 36)
    private String contaReceberId;

    @Column(name = "cliente", length = 255)
    private String cliente;

    @Column(name = "vencimento_original")
    private LocalDate vencimentoOriginal;

    @Column(name = "negociado_em")
    private LocalDateTime negociadoEm;

    @Column(name = "numero", length = 30)
    private String numero;

    @Column(name = "equipamento_id")
    private Long equipamentoId;

    @Column(name = "funcionario_id")
    private Long funcionarioId;

    @Column(name = "data")
    private LocalDate data;

    @Column(name = "descricao", columnDefinition = "text")
    private String descricao;

    @Column(name = "valor", precision = 14, scale = 2)
    private BigDecimal valor = new BigDecimal("0.00");

    @Column(name = "status", length = 50)
    private String status;

    @Column(name = "observacoes", columnDefinition = "text")
    private String observacoes;

    @Column(name = "criado_em")
    private LocalDateTime criadoEm = LocalDateTime.now();
}
