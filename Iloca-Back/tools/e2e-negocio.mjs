// Teste ponta a ponta das regras de negócio (financeiro + operação + Kafka), passando pelo gateway.
// Pré-requisitos: gateway (8080), iam, cadastros, operacao, financeiro e auditoria no ar, com o mesmo JWT_SECRET.
// Uso: SUPER_ADMIN_PASSWORD=... node tools/e2e-negocio.mjs
const GW = process.env.GW_URL ?? "http://localhost:8080/api";
const SUPER = { login: process.env.SUPER_ADMIN_LOGIN ?? "ronaldo", senha: process.env.SUPER_ADMIN_PASSWORD };
const sufixo = Date.now().toString(36);
let ok = 0, falhas = 0;
const checa = (nome, cond, extra = "") => { if (cond) { ok++; console.log(`  ok   ${nome}`); } else { falhas++; console.log(`  FALHOU ${nome} ${extra}`); } };
const chama = async (caminho, { metodo = "GET", token, corpo } = {}) => {
  const r = await fetch(GW + caminho, {
    method: metodo,
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(corpo ? { "Content-Type": "application/json" } : {}) },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  const texto = await r.text();
  let json = null; try { json = JSON.parse(texto); } catch {}
  return { status: r.status, json, texto };
};
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const ate = async (fn, tentativas = 20) => { for (let i = 0; i < tentativas; i++) { const v = await fn(); if (v) return v; await espera(500); } return null; };
const num = (v) => Number(v);

// ── preparação: duas empresas ──
const sa = (await chama("/auth/login", { metodo: "POST", corpo: SUPER })).json.token;
const mkEmpresa = async (rotulo) => {
  const e = (await chama("/empresas", { metodo: "POST", token: sa, corpo: { nome: `Neg ${rotulo} ${sufixo}` } })).json;
  await chama(`/empresas/${e.id}/admin`, { metodo: "POST", token: sa, corpo: { nome: `Admin ${rotulo}`, login: `neg.${rotulo}.${sufixo}`, senha: "SenhaForte123" } });
  const token = (await chama("/auth/login", { metodo: "POST", corpo: { login: `neg.${rotulo}.${sufixo}`, senha: "SenhaForte123" } })).json.token;
  return { id: e.id, token };
};
const A = await mkEmpresa("a");
const B = await mkEmpresa("b");

console.log("Contas bancárias e despesas");
const conta = (await chama("/contas-bancarias", { metodo: "POST", token: A.token, corpo: { nome: "Caixa A", banco: "Teste", saldo: 1000 } })).json;
checa("cria conta com saldo inicial", num(conta.saldo) === 1000, JSON.stringify(conta));
const edit = await chama(`/contas-bancarias/${conta.id}`, { metodo: "PUT", token: A.token, corpo: { nome: "Caixa A2", saldo: 999999 } });
checa("edição genérica NÃO altera o saldo", num(edit.json?.saldo) === 1000 && edit.json?.nome === "Caixa A2", edit.texto);
const saldo = async () => num((await chama(`/contas-bancarias/${conta.id}`, { token: A.token })).json.saldo);

const forcada = (await chama("/despesas", { metodo: "POST", token: A.token, corpo: { descricao: "Forçada", valor: 50, data_vencimento: "2030-01-10", status_disp: "pago", valor_pago: 50 } })).json;
checa("despesa criada pelo CRUD não nasce paga (campo protegido)", forcada.status_disp === "pendente" && forcada.valor_pago === null, JSON.stringify(forcada));

const lanc = await chama("/despesas/lancamento", { metodo: "POST", token: A.token, corpo: { descricao: "Aluguel", categoria: "Fixa", parcelas: [{ valor: 100, data_vencimento: "2030-02-10" }, { valor: 150, data_vencimento: "2030-03-10" }] } });
checa("lança despesa parcelada (2 parcelas)", lanc.status === 201 && lanc.json.ids.length === 2, lanc.texto);
const [d1, d2] = lanc.json.ids;
checa("sem conta bancária -> 400", (await chama(`/despesas/${d1}/acao`, { metodo: "POST", token: A.token, corpo: { acao: "baixar" } })).status === 400);
checa("empresa B não usa a conta bancária de A -> 400", (await chama(`/despesas/${d1}/acao`, { metodo: "POST", token: B.token, corpo: { acao: "baixar", conta_banco_id: conta.id } })).status === 404);
const bx = await chama(`/despesas/${d1}/acao`, { metodo: "POST", token: A.token, corpo: { acao: "baixar", conta_banco_id: conta.id } });
checa("baixa a parcela 1", bx.status === 200, bx.texto);
checa("saldo debitado (1000 - 100)", (await saldo()) === 900);
checa("baixar de novo -> 409", (await chama(`/despesas/${d1}/acao`, { metodo: "POST", token: A.token, corpo: { acao: "baixar", conta_banco_id: conta.id } })).status === 409);
checa("estorno sem motivo -> 400", (await chama(`/despesas/${d1}/acao`, { metodo: "POST", token: A.token, corpo: { acao: "estornar" } })).status === 400);
checa("estorna a parcela 1", (await chama(`/despesas/${d1}/acao`, { metodo: "POST", token: A.token, corpo: { acao: "estornar", motivo: "lançamento em duplicidade" } })).status === 200);
checa("saldo devolvido (1000)", (await saldo()) === 1000);

// concorrência: duas baixas ao mesmo tempo na mesma conta
const [r1, r2] = await Promise.all([
  chama(`/despesas/${d1}/acao`, { metodo: "POST", token: A.token, corpo: { acao: "baixar", conta_banco_id: conta.id } }),
  chama(`/despesas/${d2}/acao`, { metodo: "POST", token: A.token, corpo: { acao: "baixar", conta_banco_id: conta.id } }),
]);
checa("duas baixas simultâneas na mesma conta concluem", r1.status === 200 && r2.status === 200, `${r1.status} ${r2.status}`);
checa("saldo consistente após concorrência (1000 - 100 - 150)", (await saldo()) === 750, String(await saldo()));
const movs = (await chama("/movimentacoes-bancarias", { token: A.token })).json.data.filter((m) => String(m.conta_id) === String(conta.id));
checa("movimentações registradas com saldo anterior/novo", movs.length >= 4 && movs.every((m) => m.saldo_novo !== null));
checa("movimentação não pode ser criada manualmente (somente leitura) -> 404/405", [404, 405].includes((await chama("/movimentacoes-bancarias", { metodo: "POST", token: A.token, corpo: { tipo: "entrada", valor: 1, data: "2030-01-01" } })).status));

console.log("Medição -> Kafka -> Contas a receber");
const med = await chama("/medicoes", { metodo: "POST", token: A.token, corpo: { placas: [], tipo_cobranca: "Valor Mensal", valor: 500, terceiro: false, data_medicao: "2030-05-31", cliente_nome: "Cliente Teste", periodo: "2030-05", status: "aprovado", aprovado_por: "hacker" } });
checa("cria medição", med.status === 201, med.texto);
checa("status vem do servidor (aguardando), não do payload", med.json.status === "aguardando" && med.json.aprovado_por === null, JSON.stringify(med.json));
checa("B não aprova medição de A -> 404", (await chama(`/medicoes/${med.json.id}/acao`, { metodo: "POST", token: B.token, corpo: { acao: "aprovar" } })).status === 404);
checa("desconto maior que o valor -> 400", (await chama(`/medicoes/${med.json.id}/acao`, { metodo: "POST", token: A.token, corpo: { acao: "aprovar", desconto_valor: 9999 } })).status === 400);
const ap = await chama(`/medicoes/${med.json.id}/acao`, { metodo: "POST", token: A.token, corpo: { acao: "aprovar", desconto_valor: 50 } });
checa("aprova medição com desconto", ap.status === 200, ap.texto);
checa("aprovar de novo -> 409", (await chama(`/medicoes/${med.json.id}/acao`, { metodo: "POST", token: A.token, corpo: { acao: "aprovar" } })).status === 409);
const aprovada = (await chama(`/medicoes/${med.json.id}`, { token: A.token })).json;
checa("medição aprovada com valor líquido e original guardado", aprovada.status === "aprovado" && num(aprovada.valor) === 450 && num(aprovada.valor_original) === 500, JSON.stringify(aprovada));
const conta450 = await ate(async () => (await chama("/contas-receber", { token: A.token })).json.data.find((c) => String(c.medicao_id) === String(med.json.id)));
checa("financeiro gerou a conta a receber via evento Kafka", !!conta450 && num(conta450.valor_total) === 450 && conta450.cliente === "Cliente Teste", JSON.stringify(conta450));
checa("conta a receber de A não aparece para B", !(await chama("/contas-receber", { token: B.token })).json.data.some((c) => c.id === conta450?.id));
const retornoBloqueioAntes = await chama(`/medicoes/${med.json.id}/acao`, { metodo: "POST", token: A.token, corpo: { acao: "receber" } });
checa("ação inexistente -> 400", retornoBloqueioAntes.status === 400);

const rec = await chama(`/contas-receber/${conta450.id}/acao`, { metodo: "POST", token: A.token, corpo: { acao: "receber", conta_banco_id: conta.id } });
checa("recebe a conta", rec.status === 200, rec.texto);
checa("saldo creditado (750 + 450)", (await saldo()) === 1200);
const ret1 = await chama(`/medicoes/${med.json.id}/acao`, { metodo: "POST", token: A.token, corpo: { acao: "retornar", motivo: "erro de digitação" } });
checa("retornar com recebimento baixado -> 409", ret1.status === 409, ret1.texto);
checa("estorna o recebimento", (await chama(`/contas-receber/${conta450.id}/acao`, { metodo: "POST", token: A.token, corpo: { acao: "estornar", motivo: "recebimento lançado errado" } })).status === 200);
checa("saldo volta (750)", (await saldo()) === 750);
const ret2 = await chama(`/medicoes/${med.json.id}/acao`, { metodo: "POST", token: A.token, corpo: { acao: "retornar", motivo: "erro de digitação" } });
checa("retorna a medição", ret2.status === 200, ret2.texto);
const voltou = (await chama(`/medicoes/${med.json.id}`, { token: A.token })).json;
checa("medição volta a aguardando com valor original", voltou.status === "aguardando" && num(voltou.valor) === 500, JSON.stringify(voltou));
const removida = await ate(async () => !(await chama("/contas-receber", { token: A.token })).json.data.some((c) => String(c.medicao_id) === String(med.json.id)));
checa("financeiro removeu a conta a receber via evento Kafka", !!removida);

console.log("Atraso e renegociação (prejuízo)");
const cr = (await chama("/contas-receber", { metodo: "POST", token: A.token, corpo: { cliente: "Devedor", competencia: "2030-01", valor_total: 300, data_emissao: "2030-01-05", data_vencimento: "2030-01-20", status: "pago" } })).json;
checa("conta criada pelo CRUD nasce pendente (status protegido)", cr.status === "pendente", JSON.stringify(cr));
checa("atrasar sem motivo -> 400", (await chama(`/contas-receber/${cr.id}/acao`, { metodo: "POST", token: A.token, corpo: { acao: "atrasar" } })).status === 400);
checa("marca como atrasada", (await chama(`/contas-receber/${cr.id}/acao`, { metodo: "POST", token: A.token, corpo: { acao: "atrasar", motivo: "cliente não pagou" } })).status === 200);
const prj = (await chama("/prejuizos", { token: A.token })).json.data.find((p) => p.conta_receber_id === cr.id);
checa("prejuízo criado em aberto", prj?.status === "aberto" && num(prj.valor) === 300, JSON.stringify(prj));
checa("B não negocia prejuízo de A -> 404", (await chama(`/prejuizos/${prj.id}/negociar`, { metodo: "POST", token: B.token, corpo: { motivo: "tentativa", parcelas: [{ valor: 1, data_vencimento: "2030-06-01" }] } })).status === 404);
const neg = await chama(`/prejuizos/${prj.id}/negociar`, { metodo: "POST", token: A.token, corpo: { motivo: "acordo com o cliente", parcelas: [{ valor: 150, data_vencimento: "2030-06-01" }, { valor: 150, data_vencimento: "2030-07-01" }] } });
checa("negocia em 2 parcelas", neg.status === 201 && neg.json.contas.length === 2, neg.texto);
checa("renegociar de novo -> 409", (await chama(`/prejuizos/${prj.id}/negociar`, { metodo: "POST", token: A.token, corpo: { motivo: "outra vez", parcelas: [{ valor: 1, data_vencimento: "2030-06-01" }] } })).status === 409);

console.log("Acerto de saldo (senha confirmada no iam)");
checa("acerto sem senha -> 400", (await chama(`/contas-bancarias/${conta.id}/acerto`, { metodo: "POST", token: A.token, corpo: { novo_saldo: 5, motivo: "conferência de caixa" } })).status === 400);
checa("acerto com senha errada -> 403", (await chama(`/contas-bancarias/${conta.id}/acerto`, { metodo: "POST", token: A.token, corpo: { novo_saldo: 5, motivo: "conferência de caixa", senha: "errada123" } })).status === 403);
checa("acerto com a senha do usuário", (await chama(`/contas-bancarias/${conta.id}/acerto`, { metodo: "POST", token: A.token, corpo: { novo_saldo: 800, motivo: "conferência de caixa", senha: "SenhaForte123" } })).status === 200);
checa("saldo ajustado (800)", (await saldo()) === 800);

console.log("Auditoria das operações");
await espera(3000);
const aud = (await chama("/auditoria", { token: A.token })).json.data;
for (const acao of ["PAGAR", "ESTORNAR", "RECEBER", "APROVAR", "RETORNAR", "NEGOCIAR", "ACERTO_SALDO"]) {
  checa(`auditoria registrou ${acao}`, aud.some((x) => x.acao === acao));
}
checa("auditoria de A só tem eventos de A", aud.every((x) => x.empresa_id === A.id));

console.log(`\n${ok} ok, ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
