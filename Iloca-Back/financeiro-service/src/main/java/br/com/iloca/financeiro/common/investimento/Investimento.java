package br.com.iloca.financeiro.common.investimento;

import br.com.iloca.shared.tenant.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "investimentos")
@Getter
@Setter
@NoArgsConstructor
public class Investimento extends TenantEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Column(name = "empresa_emitente_id")
    private Long empresaEmitenteId;

    @Column(name = "descricao", length = 255)
    private String descricao;

    @Column(name = "tipo", length = 100)
    private String tipo;

    @Column(name = "data_inicio")
    private LocalDate dataInicio;

    @Column(name = "data_fim")
    private LocalDate dataFim;

    @Column(name = "valor_total", precision = 14, scale = 2)
    private BigDecimal valorTotal = new BigDecimal("0.00");

    @Column(name = "valor_pago", precision = 14, scale = 2)
    private BigDecimal valorPago = new BigDecimal("0.00");

    @Column(name = "valor_pendente", precision = 14, scale = 2)
    private BigDecimal valorPendente = new BigDecimal("0.00");

    @Column(name = "status", length = 50)
    private String status;

    @Column(name = "observacoes", columnDefinition = "text")
    private String observacoes;

    @Column(name = "criado_em")
    private LocalDateTime criadoEm = LocalDateTime.now();
}
