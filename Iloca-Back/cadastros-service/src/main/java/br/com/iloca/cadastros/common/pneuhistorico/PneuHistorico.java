package br.com.iloca.cadastros.common.pneuhistorico;

import br.com.iloca.shared.tenant.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDateTime;

@Entity
@Table(name = "pneus_historico")
@Getter
@Setter
@NoArgsConstructor
public class PneuHistorico extends TenantEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Column(name = "pneu_id", length = 50, nullable = false)
    private String pneuId;

    @Column(name = "tipo", length = 30, nullable = false)
    private String tipo;

    @Column(name = "data")
    private LocalDateTime data = LocalDateTime.now();

    @Column(name = "descricao", columnDefinition = "text")
    private String descricao;

    @Column(name = "usuario", length = 150)
    private String usuario;

    @Column(name = "placa", length = 20)
    private String placa;

    @Column(name = "os_id", length = 50)
    private String osId;

    @Column(name = "romaneio_id")
    private Long romaneioId;
}
