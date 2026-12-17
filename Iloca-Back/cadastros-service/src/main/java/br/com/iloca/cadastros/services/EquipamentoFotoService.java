package br.com.iloca.cadastros.services;

import br.com.iloca.shared.security.Acao;
import br.com.iloca.shared.security.AcoesPermissao;
import io.micronaut.transaction.annotation.Transactional;
import java.util.List;
import java.util.Map;
import java.util.Set;
import br.com.iloca.cadastros.common.equipamentofoto.EquipamentoFoto;
import br.com.iloca.cadastros.common.equipamentofoto.EquipamentoFotoRequestDTO;
import br.com.iloca.cadastros.common.equipamentofoto.EquipamentoFotoResponseDTO;
import br.com.iloca.cadastros.repositories.EquipamentoFotoRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;
import br.com.iloca.cadastros.repositories.EquipamentoRepository;

@Singleton
public class EquipamentoFotoService extends CrudService<EquipamentoFoto, Long, EquipamentoFotoRequestDTO, EquipamentoFotoResponseDTO> {

    private static final Set<String> POSICOES = Set.of("frente", "traseira", "lateral_esquerda", "lateral_direita", "painel", "interior_cabine");

    private final EquipamentoRepository repoEquipamento;
    private final EquipamentoFotoRepository repository;

    public EquipamentoFotoService(EquipamentoFotoRepository repository, Auditor auditor, EquipamentoRepository repoEquipamento) {
        super(repository, auditor, "frota");
        this.repoEquipamento = repoEquipamento;
        this.repository = repository;
    }

    @Transactional
    public List<EquipamentoFotoResponseDTO> doVeiculo(Sessao s, Long equipamentoId) {
        Long tenant = s.exigir("frota", Acao.VER);
        return repository.findByEmpresaIdAndEquipamentoId(tenant, equipamentoId).stream().map(this::responder).toList();
    }

    /** Grava só as posições enviadas; imagem nula remove a foto daquela posição. */
    @Transactional
    public void salvarDoVeiculo(Sessao s, Long equipamentoId, Object fotos) {
        Long tenant = s.exigir("frota", Acao.VER);
        repoEquipamento.findByIdAndEmpresaId(equipamentoId, tenant).orElseThrow(() -> ApiException.invalido("Veículo não encontrado."));
        if (!(fotos instanceof Map<?, ?> mapa)) throw ApiException.invalido("Informe as fotos.");
        List<EquipamentoFoto> atuais = repository.findByEmpresaIdAndEquipamentoId(tenant, equipamentoId);
        for (var item : mapa.entrySet()) {
            String posicao = String.valueOf(item.getKey());
            if (!POSICOES.contains(posicao)) throw ApiException.invalido("Posição de foto inválida: " + posicao + ".");
            String imagem = item.getValue() == null ? null : String.valueOf(item.getValue());
            if (imagem != null && (!imagem.startsWith("data:image/") || imagem.length() > 3_000_000)) {
                throw ApiException.invalido("Foto inválida ou grande demais.");
            }
            boolean existia = atuais.stream().anyMatch(f -> f.getPosicao().equals(posicao));
            if (imagem == null) {
                if (existia) s.exigirAcao(AcoesPermissao.FROTA_FOTO_EXCLUIR, "excluir foto do veículo");
            } else {
                s.exigirAcao(existia ? AcoesPermissao.FROTA_FOTO_ALTERAR : AcoesPermissao.FROTA_FOTO_INCLUIR,
                        existia ? "alterar foto do veículo" : "incluir foto do veículo");
            }
            atuais.stream().filter(f -> f.getPosicao().equals(posicao))
                    .forEach(f -> repository.deleteByIdAndEmpresaId(f.getId(), tenant));
            if (imagem == null) continue;
            EquipamentoFoto foto = new EquipamentoFoto();
            foto.setEmpresaId(tenant);
            foto.setEquipamentoId(equipamentoId);
            foto.setPosicao(posicao);
            foto.setImagem(imagem);
            repository.save(foto);
        }
    }

    @Override
    protected EquipamentoFoto nova() {
        return new EquipamentoFoto();
    }

    @Override
    protected void aplicar(EquipamentoFoto entidade, EquipamentoFotoRequestDTO r) {
        if (r.equipamentoId() != null) entidade.setEquipamentoId(Conv.longo(r.equipamentoId(), "equipamento_id"));
        if (r.posicao() != null) entidade.setPosicao(r.posicao());
        if (r.imagem() != null) entidade.setImagem(r.imagem());
    }

    @Override
    protected EquipamentoFotoResponseDTO responder(EquipamentoFoto entidade) {
        return new EquipamentoFotoResponseDTO(entidade.getId(),
                entidade.getEquipamentoId(),
                entidade.getPosicao(),
                entidade.getImagem());
    }

    @Override
    protected Long idDe(EquipamentoFoto entidade) {
        return entidade.getId();
    }

    @Override
    protected void antesDeCriar(EquipamentoFoto entidade, EquipamentoFotoRequestDTO r, Sessao sessao) {
        if (entidade.getEquipamentoId() == null) throw ApiException.invalido("Informe o campo equipamento_id.");
        if (entidade.getPosicao() == null || entidade.getPosicao().isBlank()) throw ApiException.invalido("Informe o campo posicao.");
        if (entidade.getImagem() == null || entidade.getImagem().isBlank()) throw ApiException.invalido("Informe o campo imagem.");
        if (entidade.getEquipamentoId() != null) {
            repoEquipamento.findByIdAndEmpresaId(entidade.getEquipamentoId(), entidade.getEmpresaId())
                    .orElseThrow(() -> ApiException.invalido("Vínculo inválido: equipamento_id."));
        }
    }

    @Override
    protected void antesDeAtualizar(EquipamentoFoto entidade, EquipamentoFotoRequestDTO r, Sessao sessao) {
        if (entidade.getEquipamentoId() != null) {
            repoEquipamento.findByIdAndEmpresaId(entidade.getEquipamentoId(), entidade.getEmpresaId())
                    .orElseThrow(() -> ApiException.invalido("Vínculo inválido: equipamento_id."));
        }
    }
}
