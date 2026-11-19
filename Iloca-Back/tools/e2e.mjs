// Teste ponta a ponta (multiempresa, hierarquia, permissões, auditoria).
// Pré-requisitos: iam (8081), cadastros (8082) e auditoria (8088) no ar, com o mesmo JWT_SECRET.
// Uso: SUPER_ADMIN_PASSWORD=... node tools/e2e.mjs
const IAM = process.env.IAM_URL ?? "http://localhost:8081";
const CAD = process.env.CAD_URL ?? "http://localhost:8082";
const AUD = process.env.AUD_URL ?? "http://localhost:8088";
const SUPER = { login: process.env.SUPER_ADMIN_LOGIN ?? "ronaldo", senha: process.env.SUPER_ADMIN_PASSWORD };
const sufixo = Date.now().toString(36);

let ok = 0, falhas = 0;
const checa = (nome, cond, extra = "") => {
  if (cond) { ok++; console.log(`  ok   ${nome}`); }
  else { falhas++; console.log(`  FALHOU ${nome} ${extra}`); }
};
const chama = async (base, caminho, { metodo = "GET", token, corpo } = {}) => {
  const r = await fetch(base + caminho, {
    method: metodo,
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(corpo ? { "Content-Type": "application/json" } : {}) },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  const texto = await r.text();
  let json = null; try { json = JSON.parse(texto); } catch {}
  return { status: r.status, json, texto };
};
const login = async (l, s) => (await chama(IAM, "/auth/login", { metodo: "POST", corpo: { login: l, senha: s } }));

console.log("Autenticação");
checa("rota sem token -> 401", (await chama(CAD, "/clientes")).status === 401);
checa("token forjado -> 401", (await chama(CAD, "/clientes", { token: "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIiwicGVyZmlsIjoiQURNSU4ifQ.assinatura-falsa" })).status === 401);
checa("senha errada -> 401", (await login(SUPER.login, "senha-errada-123")).status === 401);
const ls = await login(SUPER.login, SUPER.senha);
checa("SUPER_ADMIN loga", ls.status === 200 && ls.json?.token, JSON.stringify(ls.json));
const sa = ls.json.token;

console.log("SUPER_ADMIN");
checa("SUPER_ADMIN sem acesso a dados de negócio -> 403", (await chama(CAD, "/clientes", { token: sa })).status === 403);
const eA = await chama(IAM, "/empresas", { metodo: "POST", token: sa, corpo: { nome: `Empresa A ${sufixo}`, cnpj: `A${sufixo}` } });
const eB = await chama(IAM, "/empresas", { metodo: "POST", token: sa, corpo: { nome: `Empresa B ${sufixo}`, cnpj: `B${sufixo}` } });
checa("cria empresas A e B", eA.status === 201 && eB.status === 201, eA.texto);
checa("CNPJ duplicado -> 409", (await chama(IAM, "/empresas", { metodo: "POST", token: sa, corpo: { nome: "x", cnpj: `A${sufixo}` } })).status === 409);
const admA = await chama(IAM, `/empresas/${eA.json.id}/admin`, { metodo: "POST", token: sa, corpo: { nome: "Admin A", login: `admin.a.${sufixo}`, senha: "SenhaForte123" } });
const admB = await chama(IAM, `/empresas/${eB.json.id}/admin`, { metodo: "POST", token: sa, corpo: { nome: "Admin B", login: `admin.b.${sufixo}`, senha: "SenhaForte123" } });
checa("cria primeiro ADMIN de cada empresa", admA.status === 201 && admB.status === 201 && admA.json.perfil === "ADMIN", admA.texto);
checa("segundo ADMIN pela mesma rota -> 409", (await chama(IAM, `/empresas/${eA.json.id}/admin`, { metodo: "POST", token: sa, corpo: { nome: "Outro", login: `outro.${sufixo}`, senha: "SenhaForte123" } })).status === 409);
const eC = await chama(IAM, "/empresas", { metodo: "POST", token: sa, corpo: { nome: `Empresa C ${sufixo}` } });
checa("senha fraca recusada -> 400", (await chama(IAM, `/empresas/${eC.json.id}/admin`, { metodo: "POST", token: sa, corpo: { nome: "x", login: `fraca.${sufixo}`, senha: "123" } })).status === 400);

const a = (await login(`admin.a.${sufixo}`, "SenhaForte123")).json.token;
const b = (await login(`admin.b.${sufixo}`, "SenhaForte123")).json.token;

console.log("Hierarquia");
checa("ADMIN não lista empresas -> 403", (await chama(IAM, "/empresas", { token: a })).status === 403);
checa("ADMIN não cria empresa -> 403", (await chama(IAM, "/empresas", { metodo: "POST", token: a, corpo: { nome: "x" } })).status === 403);
checa("ADMIN não cria ADMIN -> 403", (await chama(IAM, "/usuarios", { metodo: "POST", token: a, corpo: { nome: "x", login: `adm2.${sufixo}`, senha: "SenhaForte123", perfil: "ADMIN" } })).status === 403);
checa("ADMIN não cria SUPER_ADMIN -> 403", (await chama(IAM, "/usuarios", { metodo: "POST", token: a, corpo: { nome: "x", login: `sa2.${sufixo}`, senha: "SenhaForte123", perfil: "SUPER_ADMIN" } })).status === 403);
const uA = await chama(IAM, "/usuarios", { metodo: "POST", token: a, corpo: { nome: "Leitor A", login: `leitor.a.${sufixo}`, senha: "SenhaForte123", perfil: "OPERACIONAL", empresa_id: eB.json.id } });
checa("ADMIN cria usuário", uA.status === 201, uA.texto);
checa("empresa_id do payload é ignorado (usuário fica na empresa do JWT)", uA.json?.empresa_id === eA.json.id, JSON.stringify(uA.json));
checa("ADMIN B não enxerga usuário da empresa A (id manipulado) -> 404", (await chama(IAM, `/usuarios/${uA.json.id}`, { token: b })).status === 404);
checa("ADMIN B não altera usuário da empresa A -> 404", (await chama(IAM, `/usuarios/${uA.json.id}`, { metodo: "PUT", token: b, corpo: { nome: "hack" } })).status === 404);
checa("ADMIN B não exclui usuário da empresa A -> 404", (await chama(IAM, `/usuarios/${uA.json.id}`, { metodo: "DELETE", token: b })).status === 404);
const lista = await chama(IAM, "/usuarios", { token: b });
checa("lista de usuários de B não contém os de A", !lista.json.data.some((u) => u.empresa_id !== eB.json.id));
checa("ADMIN não altera o próprio perfil -> 403", (await chama(IAM, `/usuarios/${admA.json.id}`, { metodo: "PUT", token: a, corpo: { perfil: "OPERACIONAL" } })).status === 403);
checa("ADMIN não se exclui -> 409", (await chama(IAM, `/usuarios/${admA.json.id}`, { metodo: "DELETE", token: a })).status === 409);

console.log("Multiempresa nos dados de negócio");
const cli = await chama(CAD, "/clientes", { metodo: "POST", token: a, corpo: { nome: `Cliente da A ${sufixo}`, cpf_cnpj: "123", empresa_id: eB.json.id } });
checa("ADMIN A cria cliente", cli.status === 201 && cli.json.nome, cli.texto);
checa("A lista o próprio cliente", (await chama(CAD, "/clientes", { token: a })).json.data.some((c) => c.id === cli.json.id));
checa("B não vê cliente de A na lista", !(await chama(CAD, "/clientes", { token: b })).json.data.some((c) => c.id === cli.json.id));
checa("B não lê cliente de A por id -> 404", (await chama(CAD, `/clientes/${cli.json.id}`, { token: b })).status === 404);
checa("B não altera cliente de A -> 404", (await chama(CAD, `/clientes/${cli.json.id}`, { metodo: "PUT", token: b, corpo: { nome: "hack" } })).status === 404);
checa("B não exclui cliente de A -> 404", (await chama(CAD, `/clientes/${cli.json.id}`, { metodo: "DELETE", token: b })).status === 404);
checa("cliente de A segue intacto", (await chama(CAD, `/clientes/${cli.json.id}`, { token: a })).json?.nome === `Cliente da A ${sufixo}`);
checa("campo obrigatório ausente -> 400", (await chama(CAD, "/clientes", { metodo: "POST", token: a, corpo: { cidade: "x" } })).status === 400);

console.log("Permissões no backend");
const leitor = (await login(`leitor.a.${sufixo}`, "SenhaForte123")).json.token;
checa("usuário com perfil comum lê (permissão padrão)", (await chama(CAD, "/clientes", { token: leitor })).status === 200);
checa("sem permissão de editar não cria -> 403", (await chama(CAD, "/clientes", { metodo: "POST", token: leitor, corpo: { nome: "x" } })).status === 403);
checa("sem permissão de excluir não exclui -> 403", (await chama(CAD, `/clientes/${cli.json.id}`, { metodo: "DELETE", token: leitor })).status === 403);
checa("usuário comum não gerencia usuários -> 403", (await chama(IAM, "/usuarios", { token: leitor })).status === 403);
const conceder = await chama(IAM, `/usuarios/${uA.json.id}`, { metodo: "PUT", token: a, corpo: { permissoes: ["clientes", "clientes:editar"] } });
checa("ADMIN concede permissões", conceder.status === 200, conceder.texto);
checa("permissão inventada recusada -> 400", (await chama(IAM, `/usuarios/${uA.json.id}`, { metodo: "PUT", token: a, corpo: { permissoes: ["admin"] } })).status === 400);
const leitor2 = (await login(`leitor.a.${sufixo}`, "SenhaForte123")).json.token;
checa("após novo login, pode criar", (await chama(CAD, "/clientes", { metodo: "POST", token: leitor2, corpo: { nome: `Criado pelo leitor ${sufixo}` } })).status === 201);
checa("continua sem excluir -> 403", (await chama(CAD, `/clientes/${cli.json.id}`, { metodo: "DELETE", token: leitor2 })).status === 403);

console.log("Auditoria (Kafka)");
await new Promise((r) => setTimeout(r, 4000));
const aud = await chama(AUD, "/auditoria", { token: a });
checa("ADMIN A vê a própria trilha", aud.status === 200 && aud.json.data.some((x) => x.modulo === "clientes" && x.acao === "CRIAR"), aud.texto.slice(0, 200));
checa("trilha de A não contém eventos de B", aud.json.data.every((x) => x.empresa_id === eA.json.id));
checa("usuário comum não acessa auditoria -> 403", (await chama(AUD, "/auditoria", { token: leitor })).status === 403);

console.log("Empresa inativa");
await chama(IAM, `/empresas/${eB.json.id}`, { metodo: "PUT", token: sa, corpo: { ativo: false } });
checa("login bloqueado em empresa inativa -> 403", (await login(`admin.b.${sufixo}`, "SenhaForte123")).status === 403);
checa("não exclui empresa com usuários -> 409", (await chama(IAM, `/empresas/${eB.json.id}`, { metodo: "DELETE", token: sa })).status === 409);

console.log(`\n${ok} ok, ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
