package br.com.iloca.cadastros.common.implemento;

import br.com.iloca.shared.tenant.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "implementos")
@Getter
@Setter
@NoArgsConstructor
public class Implemento extends TenantEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Column(name = "numero", length = 30)
    private String numero;

    @Column(name = "equipamento_id")
    private Long equipamentoId;

    @Column(name = "placa", length = 20)
    private String placa;

    @Column(name = "marca", length = 100)
    private String marca;

    @Column(name = "modelo", length = 100)
    private String modelo;

    @Column(name = "ano", length = 10)
    private String ano;

    @Column(name = "niev", length = 50)
    private String niev;

    @Column(name = "descricao", columnDefinition = "text")
    private String descricao;

    @Column(name = "valor_aquisicao", precision = 14, scale = 2)
    private BigDecimal valorAquisicao;

    @Column(name = "data_aquisicao")
    private LocalDate dataAquisicao;

    @Column(name = "situacao_financeira", length = 20)
    private String situacaoFinanceira;

    @Column(name = "modalidade_financiamento", length = 20)
    private String modalidadeFinanciamento;

    @Column(name = "banco_financiamento", length = 100)
    private String bancoFinanciamento;

    @Column(name = "tipo_parcela", length = 20)
    private String tipoParcela;

    @Column(name = "quantidade_parcelas")
    private Integer quantidadeParcelas;

    @Column(name = "valor_entrada", precision = 14, scale = 2)
    private BigDecimal valorEntrada;

    @Column(name = "financiamento_gerado")
    private Boolean financiamentoGerado = false;

    @Column(name = "criado_em")
    private LocalDateTime criadoEm = LocalDateTime.now();
}
