package br.com.iloca.cadastros.common.pneu;

import br.com.iloca.shared.tenant.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "pneus")
@Getter
@Setter
@NoArgsConstructor
public class Pneu extends TenantEntity {

    @Id
    @Column(name = "id")
    private String id;

    @Column(name = "codigo", length = 30)
    private String codigo;

    @Column(name = "pct_borracha")
    private Integer pctBorracha;

    @Column(name = "reformas")
    private Integer reformas = 0;

    @Column(name = "situacao", length = 20)
    private String situacao = "estoque";

    @Column(name = "placa", length = 20)
    private String placa;

    @Column(name = "numero", length = 50, nullable = false)
    private String numero;

    @Column(name = "marca", length = 100, nullable = false)
    private String marca;

    @Column(name = "modelo", length = 100)
    private String modelo;

    @Column(name = "medida", length = 50)
    private String medida;

    @Column(name = "dot", length = 20)
    private String dot;

    @Column(name = "numero_serie", length = 50)
    private String numeroSerie;

    @Column(name = "condicao", length = 50, nullable = false)
    private String condicao;

    @Column(name = "valor", length = 50)
    private String valor;

    @Column(name = "data", nullable = false)
    private LocalDate data;

    @Column(name = "observacao", columnDefinition = "text")
    private String observacao;

    @Column(name = "status", length = 50)
    private String status = "estoque";

    @Column(name = "local", length = 100)
    private String local;

    @Column(name = "reformadora", length = 100)
    private String reformadora;

    @Column(name = "data_saida")
    private LocalDate dataSaida;

    @Column(name = "previsao_retorno")
    private LocalDate previsaoRetorno;

    @Column(name = "saiu_reforma")
    private Boolean saiuReforma = false;

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();
}
