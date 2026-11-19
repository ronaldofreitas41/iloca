package br.com.iloca.operacao.services;

import br.com.iloca.operacao.common.manutencao.Manutencao;
import br.com.iloca.operacao.common.manutencao.ManutencaoRequestDTO;
import br.com.iloca.operacao.common.manutencao.ManutencaoResponseDTO;
import br.com.iloca.operacao.repositories.ManutencaoRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;
import br.com.iloca.shared.util.Json;
import br.com.iloca.shared.util.Ids;

@Singleton
public class ManutencaoService extends CrudService<Manutencao, String, ManutencaoRequestDTO, ManutencaoResponseDTO> {

    private final Json json;

    public ManutencaoService(ManutencaoRepository repository, Auditor auditor, Json json) {
        super(repository, auditor, "manutencao");
        this.json = json;
    }

    @Override
    protected Manutencao nova() {
        return new Manutencao();
    }

    @Override
    protected void aplicar(Manutencao entidade, ManutencaoRequestDTO r) {
        if (r.pneus() != null) entidade.setPneus(json.paraTexto(r.pneus()));
        if (r.osNum() != null) entidade.setOsNum(r.osNum());
        if (r.finStatus() != null) entidade.setFinStatus(r.finStatus());
        if (r.eqId() != null) entidade.setEqId(r.eqId());
        if (r.eqLbl() != null) entidade.setEqLbl(r.eqLbl());
        if (r.placa() != null) entidade.setPlaca(r.placa());
        if (r.tipo() != null) entidade.setTipo(r.tipo());
        if (r.en() != null) entidade.setEn(Conv.data(r.en(), "en"));
        if (r.sa() != null) entidade.setSa(Conv.data(r.sa(), "sa"));
        if (r.km() != null) entidade.setKm(Conv.decimal(r.km(), "km"));
        if (r.hr() != null) entidade.setHr(Conv.decimal(r.hr(), "hr"));
        if (r.pkm() != null) entidade.setPkm(Conv.decimal(r.pkm(), "pkm"));
        if (r.phr() != null) entidade.setPhr(Conv.decimal(r.phr(), "phr"));
        if (r.custo() != null) entidade.setCusto(r.custo());
        if (r.status() != null) entidade.setStatus(r.status());
        if (r.resp() != null) entidade.setResp(r.resp());
        if (r.ob() != null) entidade.setOb(r.ob());
        if (r.lancs() != null) entidade.setLancs(json.paraTexto(r.lancs()));
        if (r.checklist() != null) entidade.setChecklist(json.paraTexto(r.checklist()));
        if (r.fotos() != null) entidade.setFotos(json.paraTexto(r.fotos()));
    }

    @Override
    protected ManutencaoResponseDTO responder(Manutencao entidade) {
        return new ManutencaoResponseDTO(entidade.getId(),
                json.paraObjeto(entidade.getPneus()),
                entidade.getOsNum(),
                entidade.getFinStatus(),
                entidade.getEqId(),
                entidade.getEqLbl(),
                entidade.getPlaca(),
                entidade.getTipo(),
                entidade.getEn(),
                entidade.getSa(),
                entidade.getKm(),
                entidade.getHr(),
                entidade.getPkm(),
                entidade.getPhr(),
                entidade.getCusto(),
                entidade.getStatus(),
                entidade.getResp(),
                entidade.getOb(),
                json.paraObjeto(entidade.getLancs()),
                json.paraObjeto(entidade.getChecklist()),
                json.paraObjeto(entidade.getFotos()));
    }

    @Override
    protected String idDe(Manutencao entidade) {
        return entidade.getId();
    }

    @Override
    protected String resumo(Manutencao entidade) {
        return "Manutencao " + entidade.getId() + " - " + entidade.getPlaca();
    }

    @Override
    protected void antesDeCriar(Manutencao entidade, ManutencaoRequestDTO r, Sessao sessao) {
        entidade.setId(Ids.novo());

    }
}
