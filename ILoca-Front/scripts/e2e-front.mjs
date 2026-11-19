// Teste ponta a ponta do front (acesso, sessão e fluxos principais) contra o back-end real.
// Pré-requisitos: back-end completo no ar (gateway :8080) e o front em http://localhost:3000.
// Uso: SUPER_ADMIN_PASSWORD=... node scripts/e2e-front.mjs   (rode o front em produção: next build && next start)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
const FRONT = process.env.FRONT_URL ?? "http://localhost:3000";
const SUPER = { login: process.env.SUPER_ADMIN_LOGIN ?? "ronaldo", senha: process.env.SUPER_ADMIN_PASSWORD };
const sufixo = Date.now().toString(36);

let ok = 0, falhas = 0;
const checa = (nome, cond, extra = "") => { if (cond) { ok++; console.log(`  ok   ${nome}`); } else { falhas++; console.log(`  FALHOU ${nome} ${extra}`); } };

/** Navegador mínimo: guarda cookies, não segue redirecionamentos. */
class Navegador {
  cookies = new Map();
  async chama(caminho, { metodo = "GET", corpo, headers = {} } = {}) {
    const cookie = [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; ");
    const r = await fetch(FRONT + caminho, {
      method: metodo,
      redirect: "manual",
      headers: { ...(cookie ? { cookie } : {}), ...(corpo ? { "content-type": "application/json" } : {}), ...headers },
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
    const setCookies = r.headers.getSetCookie();
    for (const sc of setCookies) {
      const [par, ...attrs] = sc.split(";").map((s) => s.trim());
      const [nome, ...resto] = par.split("=");
      const valor = resto.join("=");
      const maxAge = attrs.find((a) => a.toLowerCase().startsWith("max-age="));
      const venceu = (maxAge && Number(maxAge.split("=")[1]) <= 0) || attrs.some((a) => /^expires=/i.test(a) && new Date(a.split("=")[1]) < new Date());
      if (venceu || valor === "") this.cookies.delete(nome); else this.cookies.set(nome, valor);
    }
    const texto = await r.text();
    let json = null; try { json = JSON.parse(texto); } catch {}
    return { status: r.status, headers: r.headers, setCookies, texto, json, local: r.headers.get("location") ?? "" };
  }
}

const redireciona = (r, para) => [307, 308].includes(r.status) && r.local.includes(para);
const segundosAteMeiaNoite = (fuso = "America/Sao_Paulo") => {
  const p = new Intl.DateTimeFormat("en-GB", { timeZone: fuso, hour: "numeric", minute: "numeric", second: "numeric", hourCycle: "h23" }).formatToParts(new Date());
  const v = (t) => Number(p.find((x) => x.type === t).value);
  return 86400 - (v("hour") * 3600 + v("minute") * 60 + v("second"));
};
const claims = (jwt) => JSON.parse(Buffer.from(jwt.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"), "base64").toString());
const jwtFalso = (expEmSegundos) => {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  return `${b64({ alg: "HS256" })}.${b64({ sub: "1", perfil: "ADMIN", exp: Math.floor(Date.now() / 1000) + expEmSegundos })}.assinatura-falsa`;
};

console.log("Visitante (sem login)");
const v = new Navegador();
checa("landing (/) é pública", (await v.chama("/")).status === 200);
const login = await v.chama("/login");
checa("/login é público", login.status === 200);
for (const p of ["/dashboard", "/clientes", "/empresas", "/usuarios", "/frota", "/medicoes", "/contas-receber", "/auditoria", "/proposta"]) {
  const r = await v.chama(p);
  checa(`${p} sem login -> redireciona para /login`, redireciona(r, `/login?redirect=${encodeURIComponent(p)}`), `${r.status} ${r.local}`);
}
checa("API sem login -> 401", (await v.chama("/api/clientes")).status === 401);
checa("API de empresas sem login -> 401", (await v.chama("/api/empresas")).status === 401);
// O aviso é montado no navegador (a página /login é pré-renderizada): precisa de um navegador de verdade.
const navegador = [process.env.CHROME_BIN, "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome", "/usr/bin/chromium"].find((c) => c && fs.existsSync(c));
if (navegador) {
  const perfil = fs.mkdtempSync(path.join(os.tmpdir(), "e2e-front-"));
  const dom = (rota) => execFileSync(navegador, ["--headless=new", "--disable-gpu", "--no-first-run", `--user-data-dir=${perfil}`, "--virtual-time-budget=6000", "--dump-dom", FRONT + rota], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 60000 });
  checa("/login?sessao=expirada mostra o aviso de sessão vencida (navegador real)", dom("/login?sessao=expirada").includes("Sua sessão expirou"));
  checa("/login normal não mostra o aviso", !dom("/login").includes("Sua sessão expirou"));
  fs.rmSync(perfil, { recursive: true, force: true });
} else {
  console.log("  (sem Edge/Chrome: verificação visual do aviso ignorada)");
}

// Preços da apresentação (HTML já vem pronto do servidor).
const landing = (await v.chama("/")).texto;
checa("landing mostra os planos e preços", ["Até 2 usuários", "R$ 300,00", "Até 4 usuários", "R$ 500,00", "Até 10 usuários", "R$ 1.000,00", "Orçamento personalizado", "Entrar em contato"].every((t) => landing.includes(t)));
checa("landing tem o link Preços no menu", landing.includes('href="#precos"'));

console.log("Login");
const sa = new Navegador();
const errado = await sa.chama("/api/auth/login", { metodo: "POST", corpo: { login: SUPER.login, senha: "senha-errada-1" } });
checa("senha errada -> 401 e nenhum cookie de sessão", errado.status === 401 && !sa.cookies.has("mh3_token"));
const entrada = await sa.chama("/api/auth/login", { metodo: "POST", corpo: SUPER });
checa("SUPER_ADMIN loga", entrada.status === 200 && entrada.json?.usuario?.perfil === "SUPER_ADMIN", entrada.texto.slice(0, 200));
const cookieToken = entrada.setCookies.find((c) => c.startsWith("mh3_token="));
checa("token vai em cookie HttpOnly", !!cookieToken && /httponly/i.test(cookieToken));
checa("o JWT não é devolvido ao JavaScript (corpo sem token real)", !entrada.texto.includes("eyJ") && entrada.json?.token === "sessao");
const jwt = sa.cookies.get("mh3_token");
const maxAge = Number(/max-age=(\d+)/i.exec(cookieToken ?? "")?.[1] ?? 0);
const esperado = segundosAteMeiaNoite();
checa(`cookie dura até 00:00 (≈${esperado}s)`, Math.abs(maxAge - esperado) <= 5, `max-age=${maxAge}`);
const exp = claims(jwt).exp;
checa("exp do JWT é a próxima meia-noite de São Paulo", Math.abs(exp - Math.floor(Date.now() / 1000) - esperado) <= 5, `exp em ${exp - Math.floor(Date.now() / 1000)}s`);
checa("há um marcador de sessão para detectar vencimento", sa.cookies.has("mh3_ativa"));

console.log("Navegação com login");
const painel = await sa.chama("/empresas");
checa("página protegida abre com login", painel.status === 200);
checa("página protegida não fica em cache", /no-store/.test(painel.headers.get("cache-control") ?? ""));
checa("/login com sessão válida vai para o painel", redireciona(await sa.chama("/login"), "/dashboard"));
const eu = await sa.chama("/api/auth/me");
checa("/api/auth/me devolve o usuário da sessão", eu.status === 200 && eu.json?.perfil === "SUPER_ADMIN");
const semCookie = new Navegador();
checa("Authorization enviado pelo navegador é ignorado (só vale o cookie)", (await semCookie.chama("/api/auth/me", { headers: { authorization: `Bearer ${jwt}` } })).status === 401);

console.log("SUPER_ADMIN: empresas pelo front");
const nomeEmpresa = `Teste Front ${sufixo}`;
const emp = await sa.chama("/api/empresas", { metodo: "POST", corpo: { nome: nomeEmpresa, cnpj: `F${sufixo}` } });
checa("cria empresa", emp.status === 201, emp.texto);
const loginAdmin = `admin.front.${sufixo}`;
const adm = await sa.chama(`/api/empresas/${emp.json.id}/admin`, { metodo: "POST", corpo: { nome: "Admin Front", login: loginAdmin, senha: "SenhaForte123" } });
checa("cria o primeiro ADMIN da empresa", adm.status === 201 && adm.json?.perfil === "ADMIN", adm.texto);
checa("lista empresas", (await sa.chama("/api/empresas")).json?.data?.some((e) => e.id === emp.json.id));
checa("SUPER_ADMIN sem acesso a dados de negócio -> 403", (await sa.chama("/api/clientes")).status === 403);

console.log("ADMIN: usuários e dados da empresa");
const ad = new Navegador();
const entradaAdmin = await ad.chama("/api/auth/login", { metodo: "POST", corpo: { login: loginAdmin, senha: "SenhaForte123" } });
checa("ADMIN loga", entradaAdmin.status === 200 && entradaAdmin.json?.usuario?.empresa_id === emp.json.id, entradaAdmin.texto.slice(0, 160));
checa("ADMIN não administra empresas -> 403", (await ad.chama("/api/empresas")).status === 403);
const catalogo = await ad.chama("/api/perfis/catalogo");
checa("catálogo de permissões", Array.isArray(catalogo.json) && catalogo.json.includes("clientes:editar"), catalogo.texto.slice(0, 120));
const emitentes = await ad.chama("/api/empresas/emitentes");
checa("emitentes = a própria empresa (para frota/medições/propostas)", emitentes.json?.data?.length === 1 && emitentes.json.data[0].nome === nomeEmpresa, emitentes.texto.slice(0, 160));
checa("/empresas/atual", (await ad.chama("/api/empresas/atual")).json?.nome === nomeEmpresa);
const loginUser = `leitor.front.${sufixo}`;
const user = await ad.chama("/api/usuarios", { metodo: "POST", corpo: { nome: "Leitor", login: loginUser, senha: "SenhaForte123", perfil: "FINANCEIRO", permissoes: ["clientes"] } });
checa("ADMIN cria usuário com permissões escolhidas", user.status === 201 && user.json?.permissoes?.join() === "clientes", user.texto);
checa("ADMIN não cria outro ADMIN -> 403", (await ad.chama("/api/usuarios", { metodo: "POST", corpo: { nome: "x", login: `x.${sufixo}`, senha: "SenhaForte123", perfil: "ADMIN" } })).status === 403);
checa("ADMIN cria cliente", (await ad.chama("/api/clientes", { metodo: "POST", corpo: { nome: `Cliente ${sufixo}` } })).status === 201);

console.log("Recursos novos pelo proxy do front");
checa("Gestão à vista (/api/pendencias)", (await ad.chama("/api/pendencias")).json?.acesso !== undefined);
checa("Contas a vencer (/api/contas-vencidas)", Array.isArray((await ad.chama("/api/contas-vencidas")).json?.pagar));
const audit = await ad.chama("/api/auditoria?limite=3&pagina=1");
checa("Auditoria com paginação e filtros (/api/auditoria)", audit.json?.filtros !== undefined && audit.json.limite === 3 && typeof audit.json.total === "number", audit.texto.slice(0, 150));
const hoje = new Date().toISOString().slice(0, 10);
const relat = await ad.chama(`/api/relatorios-financeiro?tipo=a-receber&inicio=${hoje}&fim=${hoje}`);
checa("Relatórios (/api/relatorios-financeiro)", relat.status === 200 && Array.isArray(relat.json?.colunas), relat.texto.slice(0, 150));
checa("Relatórios de estoque (/api/relatorios-cadastros)", (await ad.chama(`/api/relatorios-cadastros?tipo=estoque&inicio=${hoje}&fim=${hoje}`)).status === 200);
checa("Relatórios de faturamento (/api/relatorios-operacao)", (await ad.chama(`/api/relatorios-operacao?tipo=faturamento&inicio=${hoje}&fim=${hoje}`)).status === 200);
const lanc = await ad.chama("/api/despesas/lancamento", { metodo: "POST", corpo: { descricao: "Teste front", parcelas: [{ valor: 10, data_vencimento: hoje }, { valor: 20, data_vencimento: hoje }] } });
checa("Contas a pagar: lançamento parcelado (rota usada pela tela)", lanc.status === 201 && lanc.json?.ids?.length === 2, lanc.texto.slice(0, 150));

const us = new Navegador();
await us.chama("/api/auth/login", { metodo: "POST", corpo: { login: loginUser, senha: "SenhaForte123" } });
checa("usuário comum lê clientes", (await us.chama("/api/clientes")).status === 200);
checa("usuário comum não cria cliente -> 403", (await us.chama("/api/clientes", { metodo: "POST", corpo: { nome: "x" } })).status === 403);
checa("usuário comum não vê a tela de usuários... mas a API recusa -> 403", (await us.chama("/api/usuarios")).status === 403);

console.log("Sessão vencida");
const venc = new Navegador();
venc.cookies.set("mh3_token", jwtFalso(-60)); // exp no passado
venc.cookies.set("mh3_ativa", "1");
const rd = await venc.chama("/dashboard");
checa("página protegida com sessão vencida -> /login com aviso e volta para a tela", redireciona(rd, "/login?sessao=expirada&redirect=%2Fdashboard"), `${rd.status} ${rd.local}`);
checa("os cookies vencidos são descartados", !venc.cookies.has("mh3_token") && !venc.cookies.has("mh3_ativa"));

const venc2 = new Navegador();
venc2.cookies.set("mh3_ativa", "1"); // o cookie do token já sumiu (venceu à meia-noite)
const entrandoNoSite = await venc2.chama("/");
checa("ao ENTRAR NO SITE (landing) com sessão vencida -> login com aviso", redireciona(entrandoNoSite, "/login?sessao=expirada"), `${entrandoNoSite.status} ${entrandoNoSite.local}`);
const venc3 = new Navegador();
venc3.cookies.set("mh3_ativa", "1");
const rdClientes = await venc3.chama("/clientes");
checa("qualquer página com sessão vencida -> login com aviso", redireciona(rdClientes, "/login?sessao=expirada"), rdClientes.local);

console.log("Token inválido");
const forjado = new Navegador();
forjado.cookies.set("mh3_token", jwtFalso(3600)); // não expirado, mas assinatura falsa
const api401 = await forjado.chama("/api/clientes");
checa("token com assinatura falsa -> 401 na API (o back-end valida)", api401.status === 401);
checa("o cookie inválido é removido", !forjado.cookies.has("mh3_token"));
checa("depois disso as páginas voltam a exigir login", redireciona(await forjado.chama("/dashboard"), "/login"));

console.log("Logout");
const sair = await ad.chama("/api/auth/logout", { metodo: "POST" });
checa("logout responde ok", sair.status === 200);
checa("logout remove o cookie de sessão e o marcador", !ad.cookies.has("mh3_token") && !ad.cookies.has("mh3_ativa"));
checa("depois do logout o painel exige login (sem aviso de vencimento)", redireciona(await ad.chama("/dashboard"), "/login?redirect=%2Fdashboard") && !(await ad.chama("/dashboard")).local.includes("sessao=expirada"));
checa("depois do logout a landing volta a ser pública", (await ad.chama("/")).status === 200);
checa("depois do logout a API recusa -> 401", (await ad.chama("/api/clientes")).status === 401);

console.log(`\n${ok} ok, ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
