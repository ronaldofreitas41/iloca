package br.com.iloca.cadastros.common.checklist;

import br.com.iloca.shared.tenant.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDateTime;

@Entity
@Table(name = "checklists")
@Getter
@Setter
@NoArgsConstructor
public class Checklist extends TenantEntity {

    @Id
    @Column(name = "id")
    private String id;

    @Column(name = "nome", length = 100, nullable = false)
    private String nome;

    @Column(name = "categoria", length = 100, nullable = false)
    private String categoria;

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();
}
