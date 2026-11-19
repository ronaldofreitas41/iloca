package br.com.iloca.operacao.common.medicao;

import br.com.iloca.shared.tenant.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "medicoes")
@Getter
@Setter
@NoArgsConstructor
public class Medicao extends TenantEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Column(name = "contrato_id")
    private Long contratoId;

    @Column(name = "modalidade", length = 20)
    private String modalidade = "frota";

    @Column(name = "papel", length = 20)
    private String papel = "contratante";

    @Column(name = "medicao_principal_id")
    private Long medicaoPrincipalId;

    @Column(name = "data_vencimento")
    private LocalDate dataVencimento;

    @Column(name = "desconto_percentual", precision = 5, scale = 2)
    private BigDecimal descontoPercentual = new BigDecimal("0.00");

    @Column(name = "desconto_valor", precision = 12, scale = 2)
    private BigDecimal descontoValor = new BigDecimal("0.00");

    @Column(name = "valor_original", precision = 10, scale = 2)
    private BigDecimal valorOriginal;

    @Column(name = "corretor_nome", length = 150)
    private String corretorNome;

    @Column(name = "corretor_valor", precision = 12, scale = 2)
    private BigDecimal corretorValor = new BigDecimal("0.00");

    @Column(name = "valor_excedente", precision = 12, scale = 2)
    private BigDecimal valorExcedente = new BigDecimal("0.00");

    @Column(name = "aprovado_em")
    private LocalDateTime aprovadoEm;

    @Column(name = "aprovado_por", length = 150)
    private String aprovadoPor;

    @Column(name = "numero", length = 30)
    private String numero;

    @Column(name = "placas", columnDefinition = "text", nullable = false)
    private String placas;

    @Column(name = "tipo_cobranca", length = 100, nullable = false)
    private String tipoCobranca;

    @Column(name = "dias_mes")
    private Integer diasMes;

    @Column(name = "valor", precision = 10, scale = 2, nullable = false)
    private BigDecimal valor;

    @Column(name = "terceiro", nullable = false)
    private Boolean terceiro;

    @Column(name = "valor_terceiro", precision = 10, scale = 2)
    private BigDecimal valorTerceiro;

    @Column(name = "horas_extras", precision = 10, scale = 2)
    private BigDecimal horasExtras;

    @Column(name = "data_medicao", nullable = false)
    private LocalDateTime dataMedicao;

    @Column(name = "parceiro", length = 255)
    private String parceiro;

    @Column(name = "observacoes", columnDefinition = "text")
    private String observacoes;

    @Column(name = "status", columnDefinition = "text")
    private String status = "aguardando";

    @Column(name = "periodo", length = 45)
    private String periodo;

    @Column(name = "valor_hora_extra", precision = 10, scale = 2)
    private BigDecimal valorHoraExtra;

    @Column(name = "conta_recebimento_id")
    private Long contaRecebimentoId;

    @Column(name = "obs_internas", length = 100)
    private String obsInternas;

    @Column(name = "cliente_id", length = 255)
    private String clienteId;

    @Column(name = "empresa_emitente_id")
    private Long empresaEmitenteId;

    @Column(name = "vendas", columnDefinition = "text")
    private String vendas;

    @Column(name = "obra", length = 150)
    private String obra;

    @Column(name = "cliente_nome", length = 255)
    private String clienteNome;
}
