package br.com.iloca.operacao.services;

import br.com.iloca.operacao.clients.FinanceiroClient;
import br.com.iloca.operacao.common.medicao.MedicaoAcaoRequestDTO;
import br.com.iloca.operacao.kafka.event.MedicaoAprovadaEventDTO;
import br.com.iloca.operacao.kafka.event.MedicaoRetornadaEventDTO;
import br.com.iloca.operacao.kafka.producer.MedicaoProducer;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.HttpStatus;
import jakarta.inject.Singleton;

import java.util.List;

/**
 * Orquestra aprovar/retornar: transação local (MedicaoTransacoes) -> commit -> evento Kafka.
 * O financeiro reage ao evento e gera/remove os lançamentos (consistência eventual).
 */
@Singleton
public class MedicaoAcoesService {

    private final MedicaoTransacoes transacoes;
    private final MedicaoProducer producer;
    private final FinanceiroClient financeiro;
    private final Auditor auditor;

    public MedicaoAcoesService(MedicaoTransacoes transacoes, MedicaoProducer producer, FinanceiroClient financeiro, Auditor auditor) {
        this.transacoes = transacoes;
        this.producer = producer;
        this.financeiro = financeiro;
        this.auditor = auditor;
    }

    public void aprovar(Sessao s, Long id, MedicaoAcaoRequestDTO r) {
        MedicaoAprovadaEventDTO evento = transacoes.aprovar(s, id, r.descontoValor());
        producer.aprovada(String.valueOf(evento.empresaId()), evento);
        auditor.registrar(s, "APROVAR", "medicoes", id, "Medição " + evento.numero() + " aprovada; lançamentos solicitados ao financeiro");
    }

    public void retornar(Sessao s, String authorization, Long id, MedicaoAcaoRequestDTO r) {
        String motivo = r.motivo() == null ? "" : r.motivo().trim();
        if (motivo.length() < 5) throw ApiException.invalido("Informe o motivo do retorno (mínimo 5 caracteres) para a auditoria.");
        // Retorno só é permitido sem baixa: consulta ao financeiro antes de mudar o status.
        List<Long> afetados = transacoes.idsAfetados(s, id);
        for (Long medicaoId : afetados) {
            FinanceiroClient.Baixas baixas;
            try {
                baixas = financeiro.baixas(authorization, medicaoId);
            } catch (RuntimeException e) {
                org.slf4j.LoggerFactory.getLogger(MedicaoAcoesService.class).error("Falha ao consultar o financeiro", e);
                throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Não foi possível verificar os lançamentos no financeiro agora. Tente novamente.");
            }
            if (baixas.recebimento_baixado()) throw ApiException.conflito("Existe recebimento já baixado para esta medição. Estorne o recebimento antes de retornar.");
            if (baixas.pagamento_baixado()) throw ApiException.conflito("Existe pagamento já baixado para esta medição. Estorne o pagamento antes de retornar.");
        }
        MedicaoRetornadaEventDTO evento = transacoes.retornar(s, id);
        producer.retornada(String.valueOf(evento.empresaId()), evento);
        auditor.registrar(s, "RETORNAR", "medicoes", id, "Medição voltou para aguardando. Motivo: " + motivo);
    }
}
