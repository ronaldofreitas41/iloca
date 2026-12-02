package br.com.iloca.cadastros.common.listacompra;

import br.com.iloca.shared.tenant.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "lista_compras")
@Getter
@Setter
@NoArgsConstructor
public class ListaCompra extends TenantEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Column(name = "quantidade", precision = 14, scale = 3)
    private BigDecimal quantidade = BigDecimal.ONE;

    @Column(name = "descricao", length = 255)
    private String descricao;

    @Column(name = "data")
    private LocalDate data;

    @Column(name = "fornecedor", length = 150)
    private String fornecedor;

    @Column(name = "vendedor", length = 150)
    private String vendedor;

    @Column(name = "telefone", length = 30)
    private String telefone;

    @Column(name = "status", length = 20)
    private String status = "pendente";

    @Column(name = "comprado_em")
    private LocalDateTime compradoEm;

    @Column(name = "comprado_por", length = 150)
    private String compradoPor;

    @Column(name = "criado_por", length = 150)
    private String criadoPor;

    @Column(name = "criado_em")
    private LocalDateTime criadoEm = LocalDateTime.now();
}
