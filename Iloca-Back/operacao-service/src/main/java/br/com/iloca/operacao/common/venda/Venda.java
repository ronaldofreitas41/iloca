package br.com.iloca.operacao.common.venda;

import br.com.iloca.shared.tenant.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "vendas")
@Getter
@Setter
@NoArgsConstructor
public class Venda extends TenantEntity {

    @Id
    @Column(name = "id")
    private String id;

    @Column(name = "numero", length = 20, nullable = false)
    private String numero;

    @Column(name = "cliente", length = 150, nullable = false)
    private String cliente;

    @Column(name = "data", nullable = false)
    private LocalDate data;

    @Column(name = "documento", length = 100)
    private String documento;

    @Column(name = "tipo_documento", length = 50)
    private String tipoDocumento;

    @Column(name = "contato", length = 50)
    private String contato;

    @Column(name = "pagamento", length = 100)
    private String pagamento;

    @Column(name = "observacoes", columnDefinition = "text")
    private String observacoes;

    @Column(name = "sub_total", precision = 14, scale = 2)
    private BigDecimal subTotal = new BigDecimal("0.00");

    @Column(name = "desconto", precision = 14, scale = 2)
    private BigDecimal desconto = new BigDecimal("0.00");

    @Column(name = "total", precision = 14, scale = 2)
    private BigDecimal total = new BigDecimal("0.00");

    @Column(name = "status", length = 30)
    private String status = "pendente";

    @Column(name = "faturada")
    private Boolean faturada = false;

    @Column(name = "vencimento")
    private LocalDate vencimento;

    @Column(name = "avaria")
    private Boolean avaria = false;

    @Column(name = "em_medicao")
    private Boolean emMedicao = false;

    @Column(name = "sinal_medicao", length = 5)
    private String sinalMedicao;

    @Column(name = "placa_medicao", length = 20)
    private String placaMedicao;

    @Column(name = "fotos", columnDefinition = "text")
    private String fotos;

    @Column(name = "criado_em")
    private LocalDateTime criadoEm = LocalDateTime.now();

    @Column(name = "atualizado_em")
    private LocalDateTime atualizadoEm = LocalDateTime.now();

    @PreUpdate
    void tocarAtualizadoEm() {
        this.atualizadoEm = LocalDateTime.now();
    }
}
