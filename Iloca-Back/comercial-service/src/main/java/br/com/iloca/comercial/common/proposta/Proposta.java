package br.com.iloca.comercial.common.proposta;

import br.com.iloca.shared.tenant.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "propostas")
@Getter
@Setter
@NoArgsConstructor
public class Proposta extends TenantEntity {

    @Id
    @Column(name = "id")
    private String id;

    @Column(name = "empresa_emitente_id", length = 50)
    private String empresaEmitenteId;

    @Column(name = "data")
    private LocalDate data;

    @Column(name = "validade")
    private LocalDate validade;

    @Column(name = "contratante", length = 255)
    private String contratante;

    @Column(name = "obra", length = 255)
    private String obra;

    @Column(name = "veiculo", length = 255)
    private String veiculo;

    @Column(name = "modelo", length = 255)
    private String modelo;

    @Column(name = "ano", length = 10)
    private String ano;

    @Column(name = "qtd")
    private Integer qtd = 1;

    @Column(name = "cobranca_modo", length = 50)
    private String cobrancaModo;

    @Column(name = "turno_fechado")
    private Integer turnoFechado;

    @Column(name = "valor_fechado", precision = 15, scale = 2)
    private BigDecimal valorFechado;

    @Column(name = "km", length = 50)
    private String km;

    @Column(name = "horimetro", length = 50)
    private String horimetro;

    @Column(name = "mostrar_km_hr")
    private Boolean mostrarKmHr;

    @Column(name = "linhas", columnDefinition = "text")
    private String linhas;

    @Column(name = "franquia", length = 100)
    private String franquia;

    @Column(name = "obs", columnDefinition = "text")
    private String obs;

    @Column(name = "mobil_tipo", length = 50)
    private String mobilTipo;

    @Column(name = "mobil_valor", precision = 15, scale = 2)
    private BigDecimal mobilValor;

    @Column(name = "desmobil_valor", precision = 15, scale = 2)
    private BigDecimal desmobilValor;

    /** Observação da área de Mobilização / Desmobilização (sai no PDF da proposta). */
    @Column(name = "mobil_obs")
    private String mobilObs;

    /** Placa do equipamento oferecido (opcional); passa para o contrato quando é um equipamento só. */
    @Column(name = "placa", length = 12)
    private String placa;

    @Column(name = "duracao", columnDefinition = "text")
    private String duracao;

    @Column(name = "tempo_locacao")
    private Integer tempoLocacao;

    @Column(name = "multa_tipo", length = 50)
    private String multaTipo;

    @Column(name = "fidelidade")
    private Integer fidelidade;

    @Column(name = "multa_pct", precision = 5, scale = 2)
    private BigDecimal multaPct;

    @Column(name = "resp", columnDefinition = "text")
    private String resp;

    @Column(name = "seguro", columnDefinition = "text")
    private String seguro;

    @Column(name = "ciclo", length = 255)
    private String ciclo;

    @Column(name = "pagamento", length = 255)
    private String pagamento;

    @Column(name = "criado_em")
    private LocalDateTime criadoEm;

    @Column(name = "criado_por", length = 100)
    private String criadoPor;

    @Column(name = "numero", length = 50)
    private String numero;

    @Column(name = "email", length = 255)
    private String email;

    @Column(name = "fotos", columnDefinition = "text")
    private String fotos;

    @Column(name = "aprovada")
    private Boolean aprovada;

    @Column(name = "ct_assinado")
    private Boolean ctAssinado;

    @Column(name = "equips_extra", columnDefinition = "text")
    private String equipsExtra;

    @Column(name = "tem_seguro", length = 50)
    private String temSeguro;

    @Column(name = "manut_tipo", length = 50)
    private String manutTipo;

    @Column(name = "incluir_turnos")
    private Boolean incluirTurnos;

    @Column(name = "emitente", length = 100)
    private String emitente;

    @Column(name = "emitente_cnpj", length = 20)
    private String emitenteCnpj;

    @Column(name = "emitente_cidade", length = 120)
    private String emitenteCidade;

    @Column(name = "frases_excluidas", columnDefinition = "text")
    private String frasesExcluidas;

    @Column(name = "frases_personalizadas", columnDefinition = "text")
    private String frasesPersonalizadas;

    @Column(name = "clausula", columnDefinition = "text")
    private String clausula;
}
