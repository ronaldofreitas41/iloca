package br.com.iloca.comercial.services;

import br.com.iloca.comercial.common.contrato.Contrato;
import br.com.iloca.comercial.common.contrato.ContratoRequestDTO;
import br.com.iloca.comercial.common.contrato.ContratoResponseDTO;
import br.com.iloca.comercial.repositories.ContratoRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;
import br.com.iloca.comercial.common.contratoequipamento.ContratoEquipamento;
import br.com.iloca.comercial.common.contratoequipamento.ContratoEquipamentoRequestDTO;
import br.com.iloca.comercial.common.proposta.Proposta;
import br.com.iloca.comercial.repositories.ContratoEquipamentoRepository;
import br.com.iloca.comercial.repositories.PropostaRepository;
import br.com.iloca.shared.security.Acao;
import br.com.iloca.shared.sequence.SequenciaService;
import br.com.iloca.shared.util.Hoje;
import br.com.iloca.shared.util.Json;
import io.micronaut.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Singleton
public class ContratoService extends CrudService<Contrato, Long, ContratoRequestDTO, ContratoResponseDTO> {


    private final ContratoRepository repository;
    private final ContratoEquipamentoRepository repoEquipamento;
    private final ContratoEquipamentoService equipamentos;
    private final PropostaRepository repoProposta;
    private final SequenciaService sequencias;
    private final Auditor auditor;
    private final Json json;

    public ContratoService(ContratoRepository repository, Auditor auditor, ContratoEquipamentoRepository repoEquipamento,
                           ContratoEquipamentoService equipamentos, PropostaRepository repoProposta,
                           SequenciaService sequencias, Json json) {
        super(repository, auditor, "contratos");
        this.repository = repository;
        this.auditor = auditor;
        this.repoEquipamento = repoEquipamento;
        this.equipamentos = equipamentos;
        this.repoProposta = repoProposta;
        this.sequencias = sequencias;
        this.json = json;
    }

    @Override
    @Transactional
    public ContratoResponseDTO criar(Sessao sessao, ContratoRequestDTO r) {
        ContratoResponseDTO criado = super.criar(sessao, r);
        Contrato contrato = carregar(sessao.tenant(), criado.id());
        if (r.equipamentos() != null) gravarEquipamentos(contrato, r.equipamentos());
        if (r.status() == null) contrato.setStatus(situacao(contrato));
        return responder(repository.update(contrato));
    }

    @Override
    @Transactional
    public ContratoResponseDTO atualizar(Sessao sessao, Long id, ContratoRequestDTO r) {
        Long tenant = sessao.exigir(recurso(), Acao.EDITAR);
        Contrato contrato = carregar(tenant, id);
        boolean finalizado = "finalizado".equals(contrato.getStatus());
        if (finalizado && r.acao() != null && !List.of("reativar", "renovar").contains(r.acao())) {
            throw ApiException.conflito("Contrato finalizado. Reative o contrato antes.");
        }
        if (r.acao() == null) {
            if (finalizado) throw ApiException.conflito("Contrato finalizado não pode ser alterado. Reative o contrato para editar.");
            // Contrato aprovado (assinado) não se edita: é preciso desfazer a aprovação antes.
            if ("aprovado".equals(contrato.getStatus())) {
                throw ApiException.conflito("Contrato aprovado não pode ser alterado. Desfaça a aprovação para editar.");
            }
            return super.atualizar(sessao, id, r);
        }
        switch (r.acao()) {
            case "aprovar" -> aprovar(contrato, sessao);
            case "reabrir" -> reabrir(contrato);
            case "finalizar" -> finalizar(contrato);
            case "reativar" -> reativar(contrato);
            case "renovar" -> {
                return renovar(contrato, sessao);
            }
            case "devolver" -> {
                return devolver(contrato, sessao);
            }
            default -> throw ApiException.invalido("Ação inválida.");
        }
        Contrato salvo = repository.update(contrato);
        auditor.registrar(sessao, r.acao().toUpperCase(), recurso(), salvo.getId(), resumo(salvo));
        return responder(salvo);
    }

    private void aprovar(Contrato c, Sessao sessao) {
        if (vencido(c)) throw ApiException.invalido("Contrato vencido não pode ser aprovado.");
        List<String> faltas = pendencias(c, equipamentosDe(c));
        if (!faltas.isEmpty()) throw ApiException.invalido("Complete o contrato antes de aprovar. Falta: " + String.join(", ", faltas) + ".");
        c.setStatus("aprovado");
        c.setAprovadoPor(sessao.nome());
        c.setAprovadoEm(LocalDateTime.now());
        marcarProposta(c, true);
    }

    private void reabrir(Contrato c) {
        c.setStatus(situacao(c));
        c.setAprovadoPor(null);
        c.setAprovadoEm(null);
        marcarProposta(c, false);
    }

    /** Encerrado: não gera mais medições nem alertas. */
    private void finalizar(Contrato c) {
        if (!"aprovado".equals(c.getStatus()) && !vencido(c)) {
            throw ApiException.invalido("Só contrato aprovado ou vencido pode ser finalizado.");
        }
        c.setStatus("finalizado");
    }

    /** Desfaz a finalização: volta a aprovado se já tinha sido aprovado. */
    private void reativar(Contrato c) {
        if (!"finalizado".equals(c.getStatus())) throw ApiException.invalido("Este contrato não está finalizado.");
        c.setStatus(c.getAprovadoEm() != null ? "aprovado" : situacao(c));
    }

    /**
     * Devolve o contrato para a proposta: o contrato gerado é apagado e a proposta volta a "em análise",
     * liberada para edição. Aprovar a proposta de novo gera um novo contrato.
     */
    private ContratoResponseDTO devolver(Contrato c, Sessao sessao) {
        if ("aprovado".equals(c.getStatus())) {
            throw ApiException.conflito("Contrato aprovado não pode ser devolvido. Desfaça a aprovação primeiro.");
        }
        if (c.getPropostaId() == null) throw ApiException.invalido("Este contrato não veio de uma proposta.");
        ContratoResponseDTO resposta = responder(c);
        voltarPropostaParaAnalise(c);
        repoEquipamento.deleteByEmpresaIdAndContratoId(c.getEmpresaId(), c.getId());
        repository.deleteByIdAndEmpresaId(c.getId(), c.getEmpresaId());
        auditor.registrar(sessao, "DEVOLVER", recurso(), c.getId(), resumo(c) + " (devolvido para a proposta)");
        return resposta;
    }

    /** Sem o contrato, a proposta volta a "em análise" e pode ser editada de novo. */
    private void voltarPropostaParaAnalise(Contrato c) {
        if (c.getPropostaId() == null) return;
        repoProposta.findByIdAndEmpresaId(c.getPropostaId(), c.getEmpresaId()).ifPresent(p -> {
            p.setAprovada(false);
            p.setCtAssinado(false);
            repoProposta.update(p);
        });
    }

    /** A proposta já virou contrato (usado para travar a proposta aprovada). */
    boolean temContrato(Proposta p) {
        return !repository.findByEmpresaIdAndPropostaId(p.getEmpresaId(), p.getId()).isEmpty();
    }

    /** O novo contrato repete as partes e os equipamentos; período e valores ficam para informar. */
    private ContratoResponseDTO renovar(Contrato antigo, Sessao sessao) {
        String descricao = "Renovação do contrato " + antigo.getNumero();
        if (!repository.findByEmpresaIdAndDescricao(antigo.getEmpresaId(), descricao).isEmpty()) {
            throw ApiException.conflito("Este contrato já tem um novo contrato criado.");
        }
        Contrato novo = new Contrato();
        novo.setEmpresaId(antigo.getEmpresaId());
        novo.setNumero(sequencias.proximo(antigo.getEmpresaId(), "CTR"));
        novo.setDescricao(descricao);
        novo.setPropostaId(antigo.getPropostaId());
        novo.setEmpresaEmitenteId(antigo.getEmpresaEmitenteId());
        novo.setClienteId(antigo.getClienteId());
        novo.setContratante(antigo.getContratante());
        novo.setObra(antigo.getObra());
        novo.setCicloMedicao(antigo.getCicloMedicao());
        novo.setValor(BigDecimal.ZERO);
        Contrato salvo = repository.save(novo);
        for (ContratoEquipamento e : equipamentosDe(antigo)) {
            ContratoEquipamento copia = new ContratoEquipamento();
            copia.setEmpresaId(salvo.getEmpresaId());
            copia.setContratoId(salvo.getId());
            copia.setEquipamentoId(e.getEquipamentoId());
            copia.setOrigem(e.getOrigem());
            copia.setPlaca(e.getPlaca());
            copia.setModelo(e.getModelo());
            copia.setTipo(e.getTipo());
            copia.setCobranca(e.getCobranca());
            copia.setTurno(e.getTurno());
            repoEquipamento.save(copia);
        }
        auditor.registrar(sessao, "CRIAR", recurso(), salvo.getId(), resumo(salvo));
        return responder(salvo);
    }

    /**
     * Proposta aprovada vira um contrato "dados incompletos", com um equipamento por unidade proposta e os
     * valores do primeiro turno preenchido. Não repete se a proposta já tiver contrato.
     */
    void gerarDaProposta(Proposta p, Sessao sessao) {
        Long tenant = p.getEmpresaId();
        if (!repository.findByEmpresaIdAndPropostaId(tenant, p.getId()).isEmpty()) return;
        boolean porHora = "hora".equals(p.getCobrancaModo());
        BigDecimal valor = BigDecimal.ZERO;
        BigDecimal horas = BigDecimal.ZERO;
        BigDecimal valorHora = BigDecimal.ZERO;
        Integer turno = p.getTurnoFechado() == null ? 1 : p.getTurnoFechado();
        if (!porHora) {
            if (p.getValorFechado() != null) valor = p.getValorFechado();
        } else if (json.paraObjeto(p.getLinhas()) instanceof List<?> linhas) {
            for (Object o : linhas) {
                if (!(o instanceof Map<?, ?> linha)) continue;
                BigDecimal vh = numero(linha.get("vh"));
                BigDecimal vm = numero(linha.get("vm"));
                if (vh.signum() <= 0 && vm.signum() <= 0) continue;
                horas = numero(linha.get("gar"));
                valorHora = vh;
                valor = vm.signum() > 0 ? vm : vh.multiply(horas);
                turno = numero(linha.get("turno")).intValue();
                break;
            }
        }
        int quantidade = p.getQtd() == null ? 1 : Math.max(1, Math.min(p.getQtd(), 100));

        Contrato c = new Contrato();
        c.setEmpresaId(tenant);
        c.setNumero(sequencias.proximo(tenant, "CTR"));
        c.setPropostaId(p.getId());
        c.setContratante(p.getContratante());
        c.setObra(p.getObra());
        String ciclo = p.getCiclo();
        c.setCicloMedicao(ciclo != null && ciclo.length() > 50 ? ciclo.substring(0, 50) : ciclo);
        c.setValor(valor.multiply(BigDecimal.valueOf(quantidade)));
        Contrato salvo = repository.save(c);
        for (int i = 0; i < quantidade; i++) {
            ContratoEquipamento e = new ContratoEquipamento();
            e.setEmpresaId(tenant);
            e.setContratoId(salvo.getId());
            e.setTipo(p.getVeiculo());
            e.setModelo(p.getModelo());
            // a placa da proposta só identifica o equipamento quando é um só
            if (quantidade == 1) e.setPlaca(p.getPlaca());
            e.setValor(valor);
            e.setHoras(horas);
            e.setValorHora(valorHora);
            e.setCobranca(porHora ? "hora" : "fechado");
            e.setTurno(turno);
            repoEquipamento.save(e);
        }
        auditor.registrar(sessao, "CRIAR", recurso(), salvo.getId(), resumo(salvo) + " (proposta " + p.getNumero() + ")");
    }

    private static BigDecimal numero(Object v) {
        if (v == null) return BigDecimal.ZERO;
        try {
            return new BigDecimal(String.valueOf(v).trim());
        } catch (NumberFormatException e) {
            return BigDecimal.ZERO;
        }
    }

    private void gravarEquipamentos(Contrato c, List<ContratoEquipamentoRequestDTO> lista) {
        repoEquipamento.deleteByEmpresaIdAndContratoId(c.getEmpresaId(), c.getId());
        for (ContratoEquipamentoRequestDTO r : lista) {
            ContratoEquipamento e = new ContratoEquipamento();
            equipamentos.aplicar(e, r);
            e.setEmpresaId(c.getEmpresaId());
            e.setContratoId(c.getId());
            repoEquipamento.save(e);
        }
    }

    private List<ContratoEquipamento> equipamentosDe(Contrato c) {
        return repoEquipamento.findByEmpresaIdAndContratoIdOrderById(c.getEmpresaId(), c.getId());
    }

    private static boolean vazio(String s) {
        return s == null || s.isBlank();
    }

    private static boolean semValor(BigDecimal v) {
        return v == null || v.signum() <= 0;
    }

    /** O que falta para o contrato poder ser aprovado. */
    private static List<String> pendencias(Contrato c, List<ContratoEquipamento> lista) {
        List<String> faltas = new ArrayList<>();
        if (vazio(c.getContratante())) faltas.add("contratante");
        if (semValor(c.getValor())) faltas.add("valor");
        if (vazio(c.getCicloMedicao())) faltas.add("período de medição");
        if (c.getDataInicio() == null) faltas.add("início do contrato");
        if (c.getDataFim() == null) faltas.add("fim do contrato");
        if (lista.isEmpty()) {
            faltas.add("equipamentos");
        } else if (lista.stream().anyMatch(e -> vazio(e.getPlaca()) || vazio(e.getModelo()) || vazio(e.getTipo()) || semValor(e.getValor()))) {
            faltas.add("placa, modelo, tipo e valor dos equipamentos");
        }
        return faltas;
    }

    private String situacao(Contrato c) {
        return pendencias(c, equipamentosDe(c)).isEmpty() ? "completo" : "dados_incompletos";
    }

    private static boolean vencido(Contrato c) {
        return c.getDataFim() != null && c.getDataFim().isBefore(Hoje.data());
    }

    /** "Contrato assinado" na proposta acompanha a aprovação do contrato. */
    private void marcarProposta(Contrato c, boolean assinado) {
        if (c.getPropostaId() == null) return;
        repoProposta.findByIdAndEmpresaId(c.getPropostaId(), c.getEmpresaId()).ifPresent(p -> {
            p.setCtAssinado(assinado);
            repoProposta.update(p);
        });
    }

    @Override
    protected Contrato nova() {
        return new Contrato();
    }

    @Override
    protected void aplicar(Contrato entidade, ContratoRequestDTO r) {
        if (r.empresaEmitenteId() != null) entidade.setEmpresaEmitenteId(Conv.longo(r.empresaEmitenteId(), "empresa_emitente_id"));
        if (r.clienteId() != null) entidade.setClienteId(Conv.longo(r.clienteId(), "cliente_id"));
        if (r.equipamentoId() != null) entidade.setEquipamentoId(Conv.longo(r.equipamentoId(), "equipamento_id"));
        if (r.numero() != null) entidade.setNumero(r.numero());
        if (r.descricao() != null) entidade.setDescricao(r.descricao());
        if (r.dataInicio() != null) entidade.setDataInicio(Conv.data(r.dataInicio(), "data_inicio"));
        if (r.dataFim() != null) entidade.setDataFim(Conv.data(r.dataFim(), "data_fim"));
        if (r.valor() != null) entidade.setValor(Conv.decimal(r.valor(), "valor"));
        if (r.status() != null) entidade.setStatus(r.status());
        if (r.cicloMedicao() != null) entidade.setCicloMedicao(r.cicloMedicao());
        if (r.propostaId() != null) entidade.setPropostaId(r.propostaId());
        if (r.contratante() != null) entidade.setContratante(r.contratante());
        if (r.obra() != null) entidade.setObra(r.obra());
        if (r.aprovadoPor() != null) entidade.setAprovadoPor(r.aprovadoPor());
        if (r.aprovadoEm() != null) entidade.setAprovadoEm(Conv.dataHora(r.aprovadoEm(), "aprovado_em"));
        if (r.observacoes() != null) entidade.setObservacoes(r.observacoes());
        if (r.criadoEm() != null) entidade.setCriadoEm(Conv.dataHora(r.criadoEm(), "criado_em"));
        if (r.atualizadoEm() != null) entidade.setAtualizadoEm(Conv.dataHora(r.atualizadoEm(), "atualizado_em"));
    }

    @Override
    protected ContratoResponseDTO responder(Contrato entidade) {
        List<ContratoEquipamento> lista = equipamentosDe(entidade);
        String propostaNumero = entidade.getPropostaId() == null ? null
                : repoProposta.findByIdAndEmpresaId(entidade.getPropostaId(), entidade.getEmpresaId()).map(Proposta::getNumero).orElse(null);
        return new ContratoResponseDTO(entidade.getId(),
                entidade.getEmpresaEmitenteId(),
                entidade.getClienteId(),
                entidade.getEquipamentoId(),
                entidade.getNumero(),
                entidade.getDescricao(),
                entidade.getDataInicio(),
                entidade.getDataFim(),
                entidade.getValor(),
                entidade.getStatus(),
                entidade.getCicloMedicao(),
                entidade.getPropostaId(),
                entidade.getContratante(),
                entidade.getObra(),
                entidade.getAprovadoPor(),
                entidade.getAprovadoEm(),
                entidade.getObservacoes(),
                entidade.getCriadoEm(),
                entidade.getAtualizadoEm(),
                propostaNumero,
                lista.stream().map(equipamentos::responder).toList(),
                pendencias(entidade, lista),
                vencido(entidade));
    }

    @Override
    protected Long idDe(Contrato entidade) {
        return entidade.getId();
    }

    @Override
    protected String resumo(Contrato entidade) {
        return "Contrato " + entidade.getId() + " - " + entidade.getNumero();
    }

    @Override
    protected void antesDeCriar(Contrato entidade, ContratoRequestDTO r, Sessao sessao) {
        if (vazio(entidade.getNumero())) entidade.setNumero(sequencias.proximo(entidade.getEmpresaId(), "CTR"));
    }

    /** Alterar os dados refaz a situação (a trava de contrato aprovado fica em atualizar). */
    @Override
    protected void antesDeAtualizar(Contrato entidade, ContratoRequestDTO r, Sessao sessao) {
        if (r.equipamentos() != null) gravarEquipamentos(entidade, r.equipamentos());
        if (r.status() == null) reabrir(entidade);
    }

    @Override
    protected void antesDeExcluir(Contrato entidade, Sessao sessao) {
        if ("finalizado".equals(entidade.getStatus())) {
            throw ApiException.conflito("Contrato finalizado não pode ser excluído. Ele fica como histórico.");
        }
        if ("aprovado".equals(entidade.getStatus())) {
            throw ApiException.conflito("Contrato aprovado não pode ser excluído. Desfaça a aprovação primeiro.");
        }
        // Só volta para análise se não sobrar outro contrato da mesma proposta (ex.: uma renovação).
        if (entidade.getPropostaId() != null
                && repository.findByEmpresaIdAndPropostaId(entidade.getEmpresaId(), entidade.getPropostaId()).size() <= 1) {
            voltarPropostaParaAnalise(entidade);
        } else {
            marcarProposta(entidade, false);
        }
    }
}
