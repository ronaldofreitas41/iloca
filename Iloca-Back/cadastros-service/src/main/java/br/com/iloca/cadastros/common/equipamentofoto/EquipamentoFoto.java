package br.com.iloca.cadastros.common.equipamentofoto;

import br.com.iloca.shared.tenant.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "equipamento_fotos")
@Getter
@Setter
@NoArgsConstructor
public class EquipamentoFoto extends TenantEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Column(name = "equipamento_id", nullable = false)
    private Long equipamentoId;

    @Column(name = "posicao", length = 30, nullable = false)
    private String posicao;

    @Column(name = "imagem", columnDefinition = "text", nullable = false)
    private String imagem;
}
