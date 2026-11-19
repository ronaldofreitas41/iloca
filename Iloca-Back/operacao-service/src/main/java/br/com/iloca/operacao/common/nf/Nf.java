package br.com.iloca.operacao.common.nf;

import br.com.iloca.shared.tenant.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "nfs")
@Getter
@Setter
@NoArgsConstructor
public class Nf extends TenantEntity {

    @Id
    @Column(name = "id")
    private String id;

    @Column(name = "numero_nf", length = 50, nullable = false)
    private String numeroNf;

    @Column(name = "data_emissao", nullable = false)
    private LocalDate dataEmissao;

    @Column(name = "fornecedor", length = 255, nullable = false)
    private String fornecedor;

    @Column(name = "cnpj", length = 20, nullable = false)
    private String cnpj;

    @Column(name = "valor", precision = 10, scale = 2)
    private BigDecimal valor = new BigDecimal("0.00");

    @Column(name = "vencimento")
    private LocalDate vencimento;

    @Column(name = "contas_pagar")
    private Boolean contasPagar = true;

    @Column(name = "status", length = 30)
    private String status = "pendente";

    @Column(name = "observacao", columnDefinition = "text")
    private String observacao;

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();
}
