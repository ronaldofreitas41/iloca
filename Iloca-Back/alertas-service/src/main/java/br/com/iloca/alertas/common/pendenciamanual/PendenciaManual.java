package br.com.iloca.alertas.common.pendenciamanual;

import br.com.iloca.shared.tenant.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "pendencias_manuais")
@Getter
@Setter
@NoArgsConstructor
public class PendenciaManual extends TenantEntity {

    private static final int FOTO_MAXIMA = 3_000_000;

    /** alta, media ou baixa; sem valor (pendências antigas) vale media. */
    public void definirPrioridade(String valor) {
        String p = valor == null || valor.isBlank() ? "media" : valor.trim().toLowerCase();
        if (!p.equals("alta") && !p.equals("media") && !p.equals("baixa")) {
            throw br.com.iloca.shared.error.ApiException.invalido("A prioridade deve ser alta, media ou baixa.");
        }
        prioridade = p;
    }

    /** Vazio remove a foto; só aceita imagem de tamanho razoável. */
    public void definirFoto(String valor) {
        if (valor.isBlank()) {
            foto = null;
            return;
        }
        if (!valor.startsWith("data:image/")) throw br.com.iloca.shared.error.ApiException.invalido("A foto precisa ser uma imagem.");
        if (valor.length() > FOTO_MAXIMA) throw br.com.iloca.shared.error.ApiException.invalido("A foto é muito grande. Tire outra com menor resolução.");
        foto = valor;
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    /** Imagem em data URL (reduzida no navegador). */
    @Column(name = "foto", columnDefinition = "text")
    private String foto;

    @Column(name = "prioridade", length = 5)
    private String prioridade;

    @Column(name = "titulo", length = 200, nullable = false)
    private String titulo;

    @Column(name = "descricao", columnDefinition = "text")
    private String descricao;

    @Column(name = "vencimento")
    private LocalDate vencimento;

    @Column(name = "responsavel", length = 150)
    private String responsavel;

    @Column(name = "status", length = 12)
    private String status = "aberta";

    @Column(name = "criado_por", length = 150)
    private String criadoPor;

    @Column(name = "criado_em")
    private LocalDateTime criadoEm = LocalDateTime.now();

    @Column(name = "concluido_por", length = 150)
    private String concluidoPor;

    @Column(name = "concluido_em")
    private LocalDateTime concluidoEm;

    @Column(name = "remarcacoes")
    private Integer remarcacoes = 0;

    @Column(name = "remarcada_em")
    private LocalDateTime remarcadaEm;
}
