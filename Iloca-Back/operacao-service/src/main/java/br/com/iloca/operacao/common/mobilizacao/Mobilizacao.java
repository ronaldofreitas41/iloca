package br.com.iloca.operacao.common.mobilizacao;

import br.com.iloca.shared.tenant.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "mobilizacoes")
@Getter
@Setter
@NoArgsConstructor
public class Mobilizacao extends TenantEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Column(name = "placa", length = 20)
    private String placa;

    @Column(name = "horimetro", precision = 12, scale = 2)
    private BigDecimal horimetro;

    @Column(name = "numero", length = 30)
    private String numero;

    @Column(name = "equipamento_id")
    private Long equipamentoId;

    @Column(name = "contrato_id")
    private Long contratoId;

    @Column(name = "tipo", length = 50)
    private String tipo;

    @Column(name = "data")
    private LocalDate data;

    @Column(name = "local_origem", length = 255)
    private String localOrigem;

    @Column(name = "local_destino", length = 255)
    private String localDestino;

    @Column(name = "km", precision = 12, scale = 2)
    private BigDecimal km;

    @Column(name = "responsavel", length = 150)
    private String responsavel;

    @Column(name = "observacoes", columnDefinition = "text")
    private String observacoes;

    @Column(name = "criado_em")
    private LocalDateTime criadoEm = LocalDateTime.now();

    @Column(name = "atualizado_em")
    private LocalDateTime atualizadoEm = LocalDateTime.now();

    @Column(name = "checklist_id", length = 50)
    private String checklistId;

    @Column(name = "checklists", columnDefinition = "text")
    private String checklists;

    @Column(name = "estepe", length = 255)
    private String estepe;

    @Column(name = "fotos", columnDefinition = "text")
    private String fotos;

    @Column(name = "pneus_por_eixo", columnDefinition = "text")
    private String pneusPorEixo;

    @Column(name = "ciclo", length = 50)
    private String ciclo;

    @Column(name = "data_chegada")
    private LocalDate dataChegada;

    @Column(name = "status", length = 50)
    private String status = "ativo";

    @Column(name = "marca_modelo", length = 150)
    private String marcaModelo;

    @Column(name = "ano", length = 4)
    private String ano;

    @Column(name = "tipo_equipamento", length = 150)
    private String tipoEquipamento;

    @Column(name = "contratante", length = 255)
    private String contratante;

    @PreUpdate
    void tocarAtualizadoEm() {
        this.atualizadoEm = LocalDateTime.now();
    }
}
