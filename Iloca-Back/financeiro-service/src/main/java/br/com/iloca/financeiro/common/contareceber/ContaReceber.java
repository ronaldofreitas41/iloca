package br.com.iloca.financeiro.common.contareceber;

import br.com.iloca.shared.tenant.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "contas_receber")
@Getter
@Setter
@NoArgsConstructor
public class ContaReceber extends TenantEntity {

    @Id
    @Column(name = "id")
    private String id;

    @Column(name = "data_vencimento")
    private LocalDate dataVencimento;

    @Column(name = "vencimento_original")
    private LocalDate vencimentoOriginal;

    @Column(name = "data_recebimento")
    private LocalDate dataRecebimento;

    @Column(name = "conta_banco_id", length = 100)
    private String contaBancoId;

    @Column(name = "medicao_id")
    private Long medicaoId;

    @Column(name = "prejuizo_id")
    private Long prejuizoId;

    @Column(name = "venda_id", length = 20)
    private String vendaId;

    @Column(name = "numero", length = 30)
    private String numero;

    @Column(name = "contrato_id", length = 36)
    private String contratoId;

    @Column(name = "cliente", length = 255, nullable = false)
    private String cliente;

    @Column(name = "competencia", length = 7, nullable = false)
    private String competencia;

    @Column(name = "valor_total", precision = 15, scale = 2)
    private BigDecimal valorTotal = new BigDecimal("0.00");

    @Column(name = "status", length = 50)
    private String status = "pendente";

    @Column(name = "observacoes", columnDefinition = "text")
    private String observacoes;

    @Column(name = "data_emissao", nullable = false)
    private LocalDateTime dataEmissao;

    @Column(name = "criado_em")
    private LocalDateTime criadoEm = LocalDateTime.now();

    @Column(name = "atualizado_em")
    private LocalDateTime atualizadoEm = LocalDateTime.now();

    @PreUpdate
    void tocarAtualizadoEm() {
        this.atualizadoEm = LocalDateTime.now();
    }
}
