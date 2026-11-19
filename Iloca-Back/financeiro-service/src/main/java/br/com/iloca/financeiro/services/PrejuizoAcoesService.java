package br.com.iloca.financeiro.services;

import br.com.iloca.financeiro.common.acao.AcaoFinanceiraRequestDTO;
import br.com.iloca.financeiro.common.acao.AcaoFinanceiraRequestDTO.ParcelaDTO;
import br.com.iloca.financeiro.common.contareceber.ContaReceber;
import br.com.iloca.financeiro.common.prejuizo.Prejuizo;
import br.com.iloca.financeiro.repositories.ContaReceberLockRepository;
import br.com.iloca.financeiro.repositories.ContaReceberRepository;
import br.com.iloca.financeiro.repositories.PrejuizoRepository;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Acao;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import io.micronaut.transaction.annotation.Transactional;
import jakarta.inject.Singleton;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Singleton
public class PrejuizoAcoesService {

    private final PrejuizoRepository prejuizos;
    private final ContaReceberRepository contasReceber;
    private final ContaReceberLockRepository travadas;
    private final ContaReceberAcoesService acoesReceber;
    private final Auditor auditor;

    public PrejuizoAcoesService(PrejuizoRepository prejuizos, ContaReceberRepository contasReceber, ContaReceberLockRepository travadas,
                                ContaReceberAcoesService acoesReceber, Auditor auditor) {
        this.prejuizos = prejuizos;
        this.contasReceber = contasReceber;
        this.travadas = travadas;
        this.acoesReceber = acoesReceber;
        this.auditor = auditor;
    }

    /** Renegocia o prejuízo: gera as parcelas em Contas a Receber e fecha o original como renegociado. */
    @Transactional
    public List<String> negociar(Sessao s, Long id, AcaoFinanceiraRequestDTO r) {
        Long tenant = s.exigir("prejuizos", Acao.EDITAR);
        String motivo = Motivos.exigir(r.motivo());
        List<ParcelaDTO> parcelas = r.parcelas();
        if (parcelas == null || parcelas.isEmpty()) throw ApiException.invalido("Informe ao menos uma parcela.");
        Prejuizo p = prejuizos.findByIdAndEmpresaId(id, tenant).orElseThrow(() -> ApiException.naoEncontrado("Prejuízo não encontrado."));
        if (!"aberto".equals(p.getStatus())) throw ApiException.conflito("Este prejuízo já foi negociado.");
        List<String> numeros = new ArrayList<>();
        for (int i = 0; i < parcelas.size(); i++) {
            BigDecimal valor = Conv.decimal(parcelas.get(i).valor(), "valor");
            LocalDate venc = Conv.data(parcelas.get(i).dataVencimento(), "data_vencimento");
            if (valor == null || valor.signum() <= 0) throw ApiException.invalido("Informe o valor da parcela " + (i + 1) + ".");
            if (venc == null) throw ApiException.invalido("Informe o vencimento da parcela " + (i + 1) + ".");
            String obs = "Renegociação do prejuízo %s - parcela %d/%d. %s".formatted(p.getNumero(), i + 1, parcelas.size(), motivo);
            numeros.add(acoesReceber.criarParcela(tenant, p, valor, venc, obs).getNumero());
        }
        if (p.getContaReceberId() != null) {
            travadas.findByEmpresaIdAndIdForUpdate(tenant, p.getContaReceberId())
                    .filter(c -> "atrasado".equals(c.getStatus()))
                    .ifPresent(c -> {
                        c.setStatus("renegociado");
                        contasReceber.update(c);
                    });
        }
        p.setStatus("negociado");
        p.setNegociadoEm(LocalDateTime.now());
        prejuizos.update(p);
        auditor.registrar(s, "NEGOCIAR", "prejuizos", id, "%d parcela(s) geradas (%s). %s".formatted(numeros.size(), String.join(", ", numeros), motivo));
        return numeros;
    }
}
