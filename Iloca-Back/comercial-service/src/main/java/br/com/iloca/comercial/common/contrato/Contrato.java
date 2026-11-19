package br.com.iloca.comercial.common.contrato;

import br.com.iloca.shared.tenant.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "contratos")
@Getter
@Setter
@NoArgsConstructor
public class Contrato extends TenantEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Column(name = "empresa_emitente_id")
    private Long empresaEmitenteId;

    @Column(name = "cliente_id")
    private Long clienteId;

    @Column(name = "equipamento_id")
    private Long equipamentoId;

    @Column(name = "numero", length = 50)
    private String numero;

    @Column(name = "descricao", columnDefinition = "text")
    private String descricao;

    @Column(name = "data_inicio")
    private LocalDate dataInicio;

    @Column(name = "data_fim")
    private LocalDate dataFim;

    @Column(name = "valor", precision = 14, scale = 2)
    private BigDecimal valor = new BigDecimal("0.00");

    @Column(name = "status", length = 50)
    private String status = "dados_incompletos";

    @Column(name = "ciclo_medicao", length = 50)
    private String cicloMedicao;

    @Column(name = "proposta_id", length = 50)
    private String propostaId;

    @Column(name = "contratante", length = 255)
    private String contratante;

    @Column(name = "obra", length = 255)
    private String obra;

    @Column(name = "aprovado_por", length = 150)
    private String aprovadoPor;

    @Column(name = "aprovado_em")
    private LocalDateTime aprovadoEm;

    @Column(name = "observacoes", columnDefinition = "text")
    private String observacoes;

    @Column(name = "criado_em")
    private LocalDateTime criadoEm = LocalDateTime.now();

    @Column(name = "atualizado_em")
    private LocalDateTime atualizadoEm = LocalDateTime.now();

    @PreUpdate
    void tocarAtualizadoEm() {
        this.atualizadoEm = LocalDateTime.now();
    }
}
