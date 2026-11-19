package br.com.iloca.cadastros.common.romaneio;

import br.com.iloca.shared.tenant.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "romaneios")
@Getter
@Setter
@NoArgsConstructor
public class Romaneio extends TenantEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Column(name = "numero", length = 30)
    private String numero;

    @Column(name = "reformadora", length = 150)
    private String reformadora;

    @Column(name = "data_saida")
    private LocalDate dataSaida;

    @Column(name = "previsao_retorno")
    private LocalDate previsaoRetorno;

    @Column(name = "status", length = 20)
    private String status = "aberto";

    @Column(name = "observacoes", columnDefinition = "text")
    private String observacoes;

    @Column(name = "criado_por", length = 150)
    private String criadoPor;

    @Column(name = "criado_em")
    private LocalDateTime criadoEm = LocalDateTime.now();

    @Column(name = "retornado_em")
    private LocalDateTime retornadoEm;
}
