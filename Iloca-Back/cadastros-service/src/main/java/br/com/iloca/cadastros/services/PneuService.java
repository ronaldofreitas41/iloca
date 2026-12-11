package br.com.iloca.cadastros.services;

import br.com.iloca.cadastros.common.pneu.Pneu;
import br.com.iloca.cadastros.common.pneu.PneuRequestDTO;
import br.com.iloca.cadastros.common.pneu.PneuResponseDTO;
import br.com.iloca.cadastros.repositories.PneuRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.AcoesPermissao;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.transaction.annotation.Transactional;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;
import br.com.iloca.shared.sequence.SequenciaService;
import br.com.iloca.shared.util.Ids;

@Singleton
public class PneuService extends CrudService<Pneu, String, PneuRequestDTO, PneuResponseDTO> {

    private final SequenciaService sequencias;

    public PneuService(PneuRepository repository, Auditor auditor, SequenciaService sequencias) {
        super(repository, auditor, "pneus");
        this.sequencias = sequencias;
    }

    /** Cadastrar pneu (inclusive a entrada da troca na OS) exige "pneus:cadastrar", além de criar/editar. */
    @Override
    @Transactional
    public PneuResponseDTO criar(Sessao sessao, PneuRequestDTO r) {
        sessao.exigirAcao(AcoesPermissao.PNEUS_CADASTRAR, "cadastrar pneus");
        return super.criar(sessao, r);
    }

    /** Inutilizar tem rota e permissão próprias: a edição comum não troca a situação para inutilizado. */
    @Override
    @Transactional
    public PneuResponseDTO atualizar(Sessao sessao, String id, PneuRequestDTO r) {
        if ("inutilizado".equals(r.situacao())) sessao.exigirAcao(AcoesPermissao.PNEUS_INUTILIZAR, "inutilizar pneus");
        return super.atualizar(sessao, id, r);
    }

    @Override
    protected Pneu nova() {
        return new Pneu();
    }

    @Override
    protected void aplicar(Pneu entidade, PneuRequestDTO r) {
        if (r.codigo() != null) entidade.setCodigo(r.codigo());
        if (r.pctBorracha() != null) entidade.setPctBorracha(Conv.inteiro(r.pctBorracha(), "pct_borracha"));
        if (r.reformas() != null) entidade.setReformas(Conv.inteiro(r.reformas(), "reformas"));
        if (r.situacao() != null) entidade.setSituacao(r.situacao());
        if (r.placa() != null) entidade.setPlaca(r.placa());
        if (r.numero() != null) entidade.setNumero(r.numero());
        if (r.marca() != null) entidade.setMarca(r.marca());
        if (r.modelo() != null) entidade.setModelo(r.modelo());
        if (r.medida() != null) entidade.setMedida(r.medida());
        if (r.dot() != null) entidade.setDot(r.dot());
        if (r.numeroSerie() != null) entidade.setNumeroSerie(r.numeroSerie());
        if (r.condicao() != null) entidade.setCondicao(r.condicao());
        if (r.valor() != null) entidade.setValor(r.valor());
        if (r.data() != null) entidade.setData(Conv.data(r.data(), "data"));
        if (r.observacao() != null) entidade.setObservacao(r.observacao());
        if (r.status() != null) entidade.setStatus(r.status());
        if (r.local() != null) entidade.setLocal(r.local());
        if (r.reformadora() != null) entidade.setReformadora(r.reformadora());
        if (r.dataSaida() != null) entidade.setDataSaida(Conv.data(r.dataSaida(), "data_saida"));
        if (r.previsaoRetorno() != null) entidade.setPrevisaoRetorno(Conv.data(r.previsaoRetorno(), "previsao_retorno"));
        if (r.saiuReforma() != null) entidade.setSaiuReforma(Conv.bool(r.saiuReforma()));
        if (r.createdAt() != null) entidade.setCreatedAt(Conv.dataHora(r.createdAt(), "created_at"));
    }

    @Override
    protected PneuResponseDTO responder(Pneu entidade) {
        return paraResposta(entidade);
    }

    static PneuResponseDTO paraResposta(Pneu entidade) {
        return new PneuResponseDTO(entidade.getId(),
                entidade.getCodigo(),
                entidade.getPctBorracha(),
                entidade.getReformas(),
                entidade.getSituacao(),
                entidade.getPlaca(),
                entidade.getNumero(),
                entidade.getMarca(),
                entidade.getModelo(),
                entidade.getMedida(),
                entidade.getDot(),
                entidade.getNumeroSerie(),
                entidade.getCondicao(),
                entidade.getValor(),
                entidade.getData(),
                entidade.getObservacao(),
                entidade.getStatus(),
                entidade.getLocal(),
                entidade.getReformadora(),
                entidade.getDataSaida(),
                entidade.getPrevisaoRetorno(),
                entidade.getSaiuReforma(),
                entidade.getCreatedAt());
    }

    @Override
    protected String idDe(Pneu entidade) {
        return entidade.getId();
    }

    @Override
    protected String resumo(Pneu entidade) {
        return "Pneu " + entidade.getId() + " - " + entidade.getPlaca();
    }

    @Override
    protected void antesDeCriar(Pneu entidade, PneuRequestDTO r, Sessao sessao) {
        entidade.setId(Ids.novo());
        if (entidade.getNumero() == null || entidade.getNumero().isBlank()) throw ApiException.invalido("Informe o campo numero.");
        if (entidade.getMarca() == null || entidade.getMarca().isBlank()) throw ApiException.invalido("Informe o campo marca.");
        if (entidade.getCondicao() == null || entidade.getCondicao().isBlank()) throw ApiException.invalido("Informe o campo condicao.");
        if (entidade.getData() == null) throw ApiException.invalido("Informe o campo data.");
        if (entidade.getCodigo() == null || entidade.getCodigo().isBlank()) {
            entidade.setCodigo(sequencias.proximo(entidade.getEmpresaId(), "PNE"));
        }

    }
}
