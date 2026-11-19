package br.com.iloca.comercial.common.propostafrase;

import br.com.iloca.shared.tenant.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDateTime;

@Entity
@Table(name = "proposta_frases")
@Getter
@Setter
@NoArgsConstructor
public class PropostaFrase extends TenantEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Column(name = "grupo", length = 30, nullable = false)
    private String grupo;

    @Column(name = "texto", columnDefinition = "text", nullable = false)
    private String texto;

    @Column(name = "criado_por", length = 150)
    private String criadoPor;

    @Column(name = "criado_em")
    private LocalDateTime criadoEm = LocalDateTime.now();
}
