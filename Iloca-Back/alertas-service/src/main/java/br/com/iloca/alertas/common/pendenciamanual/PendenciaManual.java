package br.com.iloca.alertas.common.pendenciamanual;

import br.com.iloca.shared.tenant.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "pendencias_manuais")
@Getter
@Setter
@NoArgsConstructor
public class PendenciaManual extends TenantEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Column(name = "titulo", length = 200, nullable = false)
    private String titulo;

    @Column(name = "descricao", columnDefinition = "text")
    private String descricao;

    @Column(name = "vencimento")
    private LocalDate vencimento;

    @Column(name = "responsavel", length = 150)
    private String responsavel;

    @Column(name = "status", length = 12)
    private String status = "aberta";

    @Column(name = "criado_por", length = 150)
    private String criadoPor;

    @Column(name = "criado_em")
    private LocalDateTime criadoEm = LocalDateTime.now();

    @Column(name = "concluido_por", length = 150)
    private String concluidoPor;

    @Column(name = "concluido_em")
    private LocalDateTime concluidoEm;

    @Column(name = "remarcacoes")
    private Integer remarcacoes = 0;

    @Column(name = "remarcada_em")
    private LocalDateTime remarcadaEm;
}
