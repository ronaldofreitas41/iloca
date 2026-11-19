package br.com.iloca.cadastros.common.pneupendencia;

import br.com.iloca.shared.tenant.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDateTime;

@Entity
@Table(name = "pneu_pendencias")
@Getter
@Setter
@NoArgsConstructor
public class PneuPendencia extends TenantEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Column(name = "os_id", length = 50)
    private String osId;

    @Column(name = "os_num", length = 50)
    private String osNum;

    @Column(name = "placa", length = 20)
    private String placa;

    @Column(name = "pneu_saida_id", length = 50)
    private String pneuSaidaId;

    @Column(name = "status", length = 20)
    private String status = "pendente";

    @Column(name = "pneu_entrada_id", length = 50)
    private String pneuEntradaId;

    @Column(name = "criado_em")
    private LocalDateTime criadoEm = LocalDateTime.now();

    @Column(name = "concluido_em")
    private LocalDateTime concluidoEm;
}
