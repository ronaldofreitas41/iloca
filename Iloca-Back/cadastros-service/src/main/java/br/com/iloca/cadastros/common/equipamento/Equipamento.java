package br.com.iloca.cadastros.common.equipamento;

import br.com.iloca.shared.tenant.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "equipamentos")
@Getter
@Setter
@NoArgsConstructor
public class Equipamento extends TenantEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Column(name = "empresa_emitente_id")
    private Long empresaEmitenteId;

    @Column(name = "modalidade_financiamento", length = 20)
    private String modalidadeFinanciamento;

    @Column(name = "inmetro_venc")
    private LocalDate inmetroVenc;

    @Column(name = "outros_nome", length = 100)
    private String outrosNome;

    @Column(name = "outros_venc")
    private LocalDate outrosVenc;

    @Column(name = "valor_entrada", precision = 14, scale = 2)
    private BigDecimal valorEntrada;

    @Column(name = "financiamento_gerado")
    private Boolean financiamentoGerado = false;

    @Column(name = "placa", length = 20)
    private String placa;

    @Column(name = "serie", length = 100)
    private String serie;

    @Column(name = "frota", length = 50)
    private String frota;

    @Column(name = "tipo", length = 100)
    private String tipo;

    @Column(name = "marca", length = 100)
    private String marca;

    @Column(name = "modelo", length = 100)
    private String modelo;

    @Column(name = "ano", length = 10)
    private String ano;

    @Column(name = "renavam", length = 30)
    private String renavam;

    @Column(name = "chassi", length = 50)
    private String chassi;

    @Column(name = "km_atual", precision = 12, scale = 2)
    private BigDecimal kmAtual = new BigDecimal("0.00");

    @Column(name = "horimetro", precision = 12, scale = 2)
    private BigDecimal horimetro = new BigDecimal("0.00");

    @Column(name = "status", length = 50)
    private String status = "ativo";

    @Column(name = "observacoes", columnDefinition = "text")
    private String observacoes;

    @Column(name = "criado_em")
    private LocalDateTime criadoEm = LocalDateTime.now();

    @Column(name = "atualizado_em")
    private LocalDateTime atualizadoEm = LocalDateTime.now();

    @Column(name = "crv", length = 45)
    private String crv;

    @Column(name = "estado", length = 45)
    private String estado;

    @Column(name = "dt_km_atual")
    private LocalDateTime dtKmAtual = LocalDateTime.now();

    @Column(name = "prorietario", length = 45)
    private String prorietario;

    @Column(name = "crlv", length = 45)
    private String crlv;

    @Column(name = "valor_aquisicao", precision = 14, scale = 2)
    private BigDecimal valorAquisi_O;

    @Column(name = "data_aquisicao")
    private LocalDateTime dataAquisicao;

    @Column(name = "situacao_financeira", length = 45)
    private String situacaoFinanceira;

    @Column(name = "quantidade_parcelas", length = 45)
    private String quantidadeParcelas;

    @Column(name = "tipo_parcela", length = 45)
    private String tipoParcela;

    @Column(name = "valor_parcela", precision = 14, scale = 2)
    private BigDecimal valorParcela;

    @Column(name = "parcelas_pagas", length = 45)
    private String parcelasPagas;

    @Column(name = "data_primeira_parcela")
    private LocalDateTime dataPrimeiraParcela;

    @Column(name = "banco_financiamento", length = 45)
    private String bancoFinanciamento;

    @Column(name = "data_levantamento")
    private LocalDateTime dataLevantamento;

    @Column(name = "valor_quitacao_atual", precision = 14, scale = 2)
    private BigDecimal valorQuitacaoAtual;

    @Column(name = "valor_atualizado", precision = 14, scale = 2)
    private BigDecimal valorAtualizado;

    @Column(name = "desvalorizacao_anual", length = 45)
    private String desvalorizacaoAnual;

    @Column(name = "possui_implemento")
    private Integer possuiImplemento;

    @Column(name = "tipo_implemento", length = 45)
    private String tipoImplemento;

    @Column(name = "marca_implemento", length = 45)
    private String marcaImplemento;

    @Column(name = "modelo_implemento", length = 45)
    private String modeloImplemento;

    @Column(name = "valor_implemento", precision = 14, scale = 2)
    private BigDecimal valorImplemento;

    @Column(name = "data_compra_implemento")
    private LocalDateTime dataCompraImplemento;

    @Column(name = "obs_implemento", length = 45)
    private String obsImplemento;

    @Column(name = "vencimento_licenca_antt")
    private LocalDateTime vencimentoLicencaAntt;

    @Column(name = "cronotacografo_venc")
    private LocalDateTime cronotacografoVenc;

    @Column(name = "seguro_id", length = 45)
    private String seguroId;

    @PreUpdate
    void tocarAtualizadoEm() {
        this.atualizadoEm = LocalDateTime.now();
    }
}
