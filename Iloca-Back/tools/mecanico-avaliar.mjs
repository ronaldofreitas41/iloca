// Avalia O Mecânico (IA) com as perguntas de tools/mecanico-casos.json. Acrescente os seus casos lá:
//   deve_ter / nao_deve_ter: expressões regulares conferidas na resposta (sem diferenciar maiúsculas);
//   equipamento_id (opcional): usa o histórico daquele veículo.
// Uso: LOGIN=... SENHA=... node tools/mecanico-avaliar.mjs [parte do nome do caso]
// As respostas da IA variam: leia o texto, não olhe só o ok/FALHOU. Cada caso gasta uma pergunta da cota do dia.
import { readFileSync } from "node:fs";

const GW = process.env.GW_URL ?? "http://localhost:8080/api";
const PAUSA = Number(process.env.PAUSA_MS ?? 7000); // plano gratuito: 10 perguntas por minuto
const { LOGIN: login, SENHA: senha } = process.env;
if (!login || !senha) { console.error("Defina LOGIN e SENHA."); process.exit(2); }

const chama = async (caminho, corpo, token) => {
  const r = await fetch(GW + caminho, { method: "POST", headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(corpo) });
  return { status: r.status, json: await r.json().catch(() => null) };
};
const entrada = await chama("/auth/login", { login, senha });
if (entrada.status !== 200) { console.error("Login recusado:", entrada.json?.error ?? entrada.status); process.exit(2); }

const filtro = (process.argv[2] ?? "").toLowerCase();
const casos = JSON.parse(readFileSync(new URL("./mecanico-casos.json", import.meta.url), "utf8")).filter((c) => c.nome.toLowerCase().includes(filtro));
let falhas = 0;
for (const [i, c] of casos.entries()) {
  if (i) await new Promise((r) => setTimeout(r, PAUSA));
  const r = await chama("/mecanico/perguntar", { mensagens: [{ papel: "usuario", texto: c.pergunta }], equipamento_id: c.equipamento_id ?? null }, entrada.json.token);
  const texto = r.json?.resposta ?? "";
  const problemas = r.status !== 200 ? [`HTTP ${r.status}: ${r.json?.error}`] : [
    ...(c.deve_ter ?? []).filter((e) => !new RegExp(e, "i").test(texto)).map((e) => `faltou /${e}/`),
    ...(c.nao_deve_ter ?? []).filter((e) => new RegExp(e, "i").test(texto)).map((e) => `não devia ter /${e}/`),
  ];
  if (problemas.length) falhas++;
  console.log(`\n${problemas.length ? "FALHOU" : "ok    "} ${c.nome}${problemas.length ? ` — ${problemas.join("; ")}` : ""}\n  P: ${c.pergunta}\n  R: ${texto.replace(/\n/g, "\n     ")}`);
}
console.log(`\n${casos.length - falhas} de ${casos.length} casos ok`);
process.exit(falhas ? 1 : 0);
