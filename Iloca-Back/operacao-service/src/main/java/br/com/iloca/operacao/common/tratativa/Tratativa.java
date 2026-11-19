package br.com.iloca.operacao.common.tratativa;

import br.com.iloca.shared.tenant.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "tratativas")
@Getter
@Setter
@NoArgsConstructor
public class Tratativa extends TenantEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Column(name = "usuario_id", length = 60)
    private String usuarioId;

    @Column(name = "titulo", length = 255)
    private String titulo;

    @Column(name = "descricao", columnDefinition = "text")
    private String descricao;

    @Column(name = "responsavel", length = 150)
    private String responsavel;

    @Column(name = "prazo")
    private LocalDate prazo;

    @Column(name = "status", length = 50)
    private String status = "aberta";

    @Column(name = "criado_em")
    private LocalDateTime criadoEm = LocalDateTime.now();

    @Column(name = "atualizado_em")
    private LocalDateTime atualizadoEm = LocalDateTime.now();

    @PreUpdate
    void tocarAtualizadoEm() {
        this.atualizadoEm = LocalDateTime.now();
    }
}
