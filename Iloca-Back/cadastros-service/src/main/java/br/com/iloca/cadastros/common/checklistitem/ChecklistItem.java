package br.com.iloca.cadastros.common.checklistitem;

import br.com.iloca.shared.tenant.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDateTime;

@Entity
@Table(name = "checklist_itens")
@Getter
@Setter
@NoArgsConstructor
public class ChecklistItem extends TenantEntity {

    @Id
    @Column(name = "id")
    private String id;

    @Column(name = "checklist_id", length = 50, nullable = false)
    private String checklistId;

    @Column(name = "texto", columnDefinition = "text", nullable = false)
    private String texto;

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();
}
