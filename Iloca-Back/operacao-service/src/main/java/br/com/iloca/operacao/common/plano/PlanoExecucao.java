package br.com.iloca.operacao.common.plano;

import br.com.iloca.shared.tenant.TenantEntity;
import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;
import java.time.LocalDate;

/** Histórico: item do plano feito em uma OS. A mais recente é a base do próximo alerta. */
@Entity
@Table(name = "plano_execucoes")
@Getter
@Setter
@NoArgsConstructor
public class PlanoExecucao extends TenantEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Column(name = "item_id", nullable = false)
    private Long itemId;

    @Column(name = "equipamento_id", nullable = false)
    private Long equipamentoId;

    @Column(name = "nome", length = 120)
    private String nome;

    @Column(name = "os_id", length = 50, nullable = false)
    private String osId;

    @Column(name = "os_num", length = 50)
    private String osNum;

    @Column(name = "data", nullable = false)
    private LocalDate data;

    @Column(name = "km", precision = 12, scale = 2)
    private BigDecimal km;

    @Column(name = "hr", precision = 12, scale = 2)
    private BigDecimal hr;

    @Column(name = "usuario", length = 150)
    private String usuario;

    @Serdeable
    public record Resposta(
            @JsonProperty("itemId") Long itemId,
            @JsonProperty("nome") String nome,
            @JsonProperty("osId") String osId,
            @JsonProperty("osNum") String osNum,
            @JsonProperty("data") LocalDate data,
            @JsonProperty("km") BigDecimal km,
            @JsonProperty("hr") BigDecimal hr,
            @JsonProperty("usuario") String usuario) {}
}
