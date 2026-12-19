import { clsx, type ClassValue } from "clsx";
import { toast } from "sonner";
import { twMerge } from "tailwind-merge";
import { ApiResponse, Cliente, Permissoes } from "./types";
import { requestDeleteAuthorization } from "./delete-authorization-client";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Valor em reais; vazio ou inválido aparece como zero. */
export function formatCurrency(value?: number | string | null) {
  const numero = typeof value === "string" ? parseFloat(value) : value;
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(numero || 0);
}

export function formatDate(value: unknown) {
  if (!value) return "—";

  // Datas sem hora (ou à meia-noite UTC) são formatadas pelo texto para não recuar um dia no fuso do Brasil.
  const soData = String(value).match(/^(\d{4})-(\d{2})-(\d{2})(?:T00:00:00(?:\.000)?Z?)?$/);
  if (soData) return `${soData[3]}/${soData[2]}/${soData[1]}`;

  const date = new Date(String(value));

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleDateString("pt-BR");
}

export function formatPhone(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 11);

  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10)
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;

  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function getToken() {
  if (typeof window === "undefined") return "";

  return sessionStorage.getItem("mh3_token") || "";
}

export function isVencida(value: unknown) {
  if (!value) return false;

  const date = new Date(String(value));
  const today = new Date();

  today.setHours(0, 0, 0, 0);
  date.setHours(0, 0, 0, 0);

  return date < today;
}

export async function fetcher(url: string): Promise<ApiResponse> {
  const token = getToken();

  const response = await fetch(url, {
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...(token
        ? {
            Authorization: `Bearer ${token}`,
          }
        : {}),
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data?.error || "Não foi possível carregar os dados.");
  }

  return data;
}

export function normalizarPermissoes(
  permissoes: Permissoes | string | string[] | null | undefined,
): Permissoes {
  if (!permissoes) {
    return {};
  }

  // O back-end devolve a lista de chaves concedidas: ["clientes", "clientes:editar"].
  if (Array.isArray(permissoes)) {
    return Object.fromEntries(permissoes.map((chave) => [String(chave), true]));
  }

  if (typeof permissoes === "object") {
    return permissoes;
  }

  try {
    const resultado = JSON.parse(permissoes);

    if (
      resultado &&
      typeof resultado === "object" &&
      !Array.isArray(resultado)
    ) {
      return resultado as Permissoes;
    }

    return {};
  } catch (error) {
    console.error("Erro ao interpretar permissões:", error);
    return {};
  }
}

export function contarPermissoes(
  permissoes: Permissoes | string | null | undefined,
) {
  const permissoesNormalizadas = normalizarPermissoes(permissoes);

  const valores = Object.values(permissoesNormalizadas);

  return {
    ativas: valores.filter((valor) => valor === true).length,
    total: valores.length,
  };
}

export function formatarPermissoes(
  permissoes: Permissoes | string | null | undefined,
) {
  const { ativas, total } = contarPermissoes(permissoes);

  return `${ativas}/${total}`;
}

export function formatarTelefone(value: string) {
  const numeros = value.replace(/\D/g, "").slice(0, 11);
  if (numeros.length <= 10) {
    return numeros
      .replace(/^(\d{2})(\d)/, "($1) $2")
      .replace(/(\d{4})(\d)/, "$1-$2");
  }
  return numeros
    .replace(/^(\d{2})(\d)/, "($1) $2")
    .replace(/(\d{5})(\d)/, "$1-$2");
}

export function formatarCPF(value: string) {
  const numeros = value.replace(/\D/g, "").slice(0, 11);

  return numeros
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1-$2");
}

export function formatarCNPJ(value: string) {
  const numeros = value.replace(/\D/g, "").slice(0, 14);

  return numeros
    .replace(/^(\d{2})(\d)/, "$1.$2")
    .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1/$2")
    .replace(/(\d{4})(\d)/, "$1-$2");
}

/** CPF (até 11 dígitos) ou CNPJ (mais que isso), conforme o que for digitado. */
export function formatarCpfCnpj(value: string) {
  const numeros = (value ?? "").replace(/\D/g, "");
  return numeros.length <= 11 ? formatarCPF(numeros) : formatarCNPJ(numeros);
}

export function formatarData(value: string): string {
  // Remove tudo que não é número
  const apenasNumeros = value.replace(/\D/g, "");
  
  // Limita a 8 dígitos (DDMMAAAA)
  const limitado = apenasNumeros.slice(0, 8);
  
  // Formata como DD/MM/AAAA
  if (limitado.length >= 5) {
    return `${limitado.slice(0, 2)}/${limitado.slice(2, 4)}/${limitado.slice(4)}`;
  } else if (limitado.length >= 3) {
    return `${limitado.slice(0, 2)}/${limitado.slice(2)}`;
  }
  return limitado;
}

export async function fetchContas() {
    try {
      const res = await fetch("/api/contas-bancarias");
      const responseData = await res.json();
      return(responseData.data || responseData || []);
    } catch (error) {
      console.error("Erro ao carregar contas:", error);
    }
  }

export async function getNomesClientes(): Promise<string[]> {
  try {
    const token = getToken();
    const response = await fetch("/api/clientes", {
      credentials: "include",
      headers: {
        Accept: "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    const responseData = await response.json();

    if (!response.ok) {
      throw new Error(responseData?.error || "Não foi possível carregar os clientes.");
    }

    const clientes: Cliente[] = Array.isArray(responseData)
      ? responseData
      : responseData.data || [];

    return Array.from(new Set(clientes
      .map((cliente) => cliente.nome?.trim())
      .filter((nome): nome is string => Boolean(nome))));
  } catch (error) {
    console.error("Erro ao carregar nomes dos clientes:", error);
    return [];
  }
}

export async function deleteRegistro(url: string): Promise<boolean> {
  const autorizacao = await requestDeleteAuthorization();
  if (!autorizacao) return false;

  let response: Response;
  try {
    response = await fetch(url, {
      method: "DELETE",
      credentials: "include",
      // codificada porque cabeçalhos HTTP não aceitam acentos
      headers: { "X-Confirmacao-Senha": encodeURIComponent(autorizacao.senha) },
    });
  } catch {
    avisoErro("Não foi possível excluir: sem conexão com o servidor.");
    return false;
  }

  // O aviso sai daqui para que nenhuma tela deixe uma recusa (ex.: senha incorreta) sem mensagem.
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    avisoErro(data?.error || "Não foi possível excluir o registro.");
    return false;
  }

  return true;
}

/**
 * Exclusão em lote: pede a senha uma vez e apaga um registro por vez (em sequência, para não estourar o
 * limite de tentativas de senha do servidor). Para na primeira recusa de senha; as demais recusas
 * (ex.: registro com vínculo) são resumidas em um aviso. Devolve quantos foram excluídos.
 */
export async function deleteRegistros(urls: string[]): Promise<number> {
  if (urls.length === 0) return 0;
  const autorizacao = await requestDeleteAuthorization();
  if (!autorizacao) return 0;

  let excluidos = 0;
  const falhas: string[] = [];
  for (const url of urls) {
    let response: Response;
    try {
      response = await fetch(url, {
        method: "DELETE",
        credentials: "include",
        headers: { "X-Confirmacao-Senha": encodeURIComponent(autorizacao.senha) },
      });
    } catch {
      falhas.push("sem conexão com o servidor");
      break;
    }
    if (response.ok) {
      excluidos++;
      continue;
    }
    const data = await response.json().catch(() => null);
    const mensagem: string = data?.error || "Não foi possível excluir o registro.";
    // senha errada, muitas tentativas ou sem permissão valem para todos: não adianta seguir
    if (response.status === 403 || response.status === 429 || response.status === 401) {
      falhas.push(mensagem);
      break;
    }
    falhas.push(mensagem);
  }

  if (excluidos > 0) avisoSucesso(excluidos === 1 ? "1 registro excluído." : `${excluidos} registros excluídos.`);
  if (falhas.length > 0) {
    const naoExcluidos = urls.length - excluidos;
    const motivos = [...new Set(falhas)].slice(0, 3).join(" ");
    avisoErro(`${naoExcluidos} ${naoExcluidos === 1 ? "registro não foi excluído" : "registros não foram excluídos"}. ${motivos}`);
  }
  return excluidos;
}

/** Implementos sem vínculo com veículo: o código automático (IMP-000001) faz o papel da placa nas despesas e OS. */
export async function getImplementosAvulsos(): Promise<{ numero: string; descricao: string }[]> {
  try {
    const token = getToken();
    const res = await fetch("/api/implementos", {
      credentials: "include",
      headers: { Accept: "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    });
    const corpo = await res.json();
    const lista = corpo?.data || corpo;
    if (!res.ok || !Array.isArray(lista)) return [];
    return lista
      .filter((i: { numero?: string | null; equipamento_id?: unknown }) => i.numero && !i.equipamento_id)
      .map((i: { numero: string; descricao?: string | null }) => ({ numero: i.numero, descricao: i.descricao ?? "" }));
  } catch {
    return [];
  }
}

export async function getPlacas(): Promise<string[]> {
  try {
    const token = getToken();
    const res = await fetch("/api/equipamentos?limit=1000", {
      credentials: "include",
      headers: {
        Accept: "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    const responseData = await res.json();
    const equipamentos = responseData.data || responseData || [];

    if (!Array.isArray(equipamentos)) {
      return [];
    }

    const placas = equipamentos
      .map((eq: { placa?: string | null }) => eq.placa?.trim())
      .filter((placa): placa is string => Boolean(placa && placa.length > 0));

    return Array.from(new Set(placas)).sort();
  } catch (error) {
    console.error("Erro ao carregar placas:", error);
    return [];
  }
}

// ---------- Chamadas à API ----------

/** Chama a API e lança Error com a mensagem do servidor quando a resposta não for OK. */
export async function chamarApi<T = unknown>(
  url: string,
  method: "POST" | "PUT" | "PATCH" | "DELETE" | "GET",
  body?: unknown,
  opcoes?: { semBarra?: boolean },
): Promise<T> {
  const response = await fetch(url, {
    method,
    credentials: "include",
    semBarra: opcoes?.semBarra,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.error || "Não foi possível concluir a operação.");
  }
  return data as T;
}

export function mensagemErro(erro: unknown, padrao = "Não foi possível concluir a operação.") {
  return erro instanceof Error ? erro.message : padrao;
}

// ---------- Avisos na tela (toasts) ----------

/**
 * Falta de permissão de leitura não é avisada: a tela busca dados de vários módulos e o aviso
 * se repetia o tempo todo para quem não tem acesso a algum deles.
 */
export const semPermissaoDeLeitura = (mensagem: string) => /não tem permissão para acessar/i.test(mensagem);

export function avisoErro(mensagem: string) {
  if (!mensagem || semPermissaoDeLeitura(mensagem)) return;
  toast.error(mensagem, { duration: 10_000 });
}

let dataRecusadaEm = 0;

/** Campo de data limpo por ser inválido. */
export function avisoDataInvalida() {
  dataRecusadaEm = Date.now();
  toast.error("Data inválida. Informe uma data que exista, entre 1900 e 2100.", { id: "data-invalida", duration: 10_000 });
}

/** Algo que a pessoa precisa preencher ou corrigir antes de continuar. */
export function avisoAtencao(mensagem: string) {
  // o clique em "salvar" logo após uma data recusada só repetiria que o campo (já avisado) está vazio
  if (Date.now() - dataRecusadaEm < 600) return;
  if (mensagem) toast.warning(mensagem, { duration: 8_000 });
}

export function avisoSucesso(mensagem: string) {
  if (mensagem) toast.success(mensagem, { duration: 6_000 });
}

// ---------- Datas e valores ----------

export const DATA_MINIMA = "1900-01-01";
export const DATA_MAXIMA = "2100-12-31";

/** AAAA-MM-DD de uma data que existe no calendário e está entre 1900 e 2100. */
export function dataIsoValida(valor: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const data = new Date(`${valor}T00:00:00.000Z`);
  if (Number.isNaN(data.getTime()) || data.toISOString().slice(0, 10) !== valor) return false;
  return valor >= DATA_MINIMA && valor <= DATA_MAXIMA;
}

/** O mesmo, para o texto DD/MM/AAAA. */
export function dataBrValida(valor: string) {
  const partes = valor.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  return !!partes && dataIsoValida(`${partes[3]}-${partes[2]}-${partes[1]}`);
}

/** Data AAAA-MM-DD (ou data e hora) como DD/MM/AAAA, sem converter fuso. */
export function dataCurta(valor?: string | null, vazio = "—") {
  if (!valor) return vazio;
  const iso = valor.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`;
  return /^\d{2}\/\d{2}\/\d{4}/.test(valor) ? valor.slice(0, 10) : valor;
}

/** Data e hora no fuso do navegador. */
export function formatarDataHora(valor?: string | null, vazio = "", opcoes?: Intl.DateTimeFormatOptions) {
  if (!valor) return vazio;
  const data = new Date(valor);
  return Number.isNaN(data.getTime()) ? vazio : data.toLocaleString("pt-BR", opcoes);
}

/** DD/MM/AAAA para AAAA-MM-DD; null se a data não existir. */
export function brParaIso(valor: string) {
  const m = valor.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  const iso = `${m[3]}-${m[2]}-${m[1]}`;
  const data = new Date(`${iso}T00:00:00.000Z`);
  return !Number.isNaN(data.getTime()) && data.toISOString().slice(0, 10) === iso ? iso : null;
}

/** Converte DD/MM/AAAA para o formato da API; outros textos seguem como estão. */
export function normalizarDataParaApi(data: string) {
  if (!data) return null;
  const partes = data.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  return partes ? `${partes[3]}-${partes[2]}-${partes[1]}` : data;
}

/** Hoje em AAAA-MM-DD, no horário UTC. */
export const hojeISO = () => new Date().toISOString().slice(0, 10);

/** Valor para um <input type="date">. */
export const dataInput = (valor?: string | null) => (valor ? valor.slice(0, 10) : "");

/** Dias de hoje até a data (negativo se já passou); null sem data. */
export function diasAte(valor?: string | null) {
  if (!valor) return null;
  const alvo = new Date(`${valor.slice(0, 10)}T00:00:00`);
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  return Math.round((alvo.getTime() - hoje.getTime()) / 86_400_000);
}

/** "R$ 1.234,50", como usado nos PDFs. */
export const formatarReais = (valor: unknown) =>
  `R$ ${(Number(valor) || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// ---------- Imagens ----------

/** Lê a imagem e a reduz (lado maior 1280px, JPEG 0,75) para o registro caber no banco e no envio. */
export function lerImagemComprimida(arquivo: File, ladoMaximo = 1280, qualidade = 0.75): Promise<string> {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onerror = () => reject(new Error(`Não foi possível ler a imagem ${arquivo.name}`));
    leitor.onload = () => {
      const original = String(leitor.result);
      const imagem = new Image();
      imagem.onerror = () => resolve(original);
      imagem.onload = () => {
        try {
          const escala = Math.min(1, ladoMaximo / Math.max(imagem.width, imagem.height));
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(imagem.width * escala));
          canvas.height = Math.max(1, Math.round(imagem.height * escala));
          const contexto = canvas.getContext("2d");
          if (!contexto) return resolve(original);
          contexto.fillStyle = "#fff";
          contexto.fillRect(0, 0, canvas.width, canvas.height);
          contexto.drawImage(imagem, 0, 0, canvas.width, canvas.height);
          const reduzida = canvas.toDataURL("image/jpeg", qualidade);
          resolve(reduzida.length < original.length ? reduzida : original);
        } catch {
          resolve(original);
        }
      };
      imagem.src = original;
    };
    leitor.readAsDataURL(arquivo);
  });
}

/** Lê uma imagem escolhida pelo usuário e a reduz (lado maior e qualidade) para caber no banco e no PDF. */
export function lerImagemReduzida(arquivo: File, ladoMax = 1100, qualidade = 0.72): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!arquivo.type.startsWith("image/")) return reject(new Error("Escolha um arquivo de imagem."));
    const leitor = new FileReader();
    leitor.onerror = () => reject(new Error("Não foi possível ler a imagem."));
    leitor.onload = () => {
      const original = String(leitor.result);
      const img = new Image();
      img.onerror = () => reject(new Error("Imagem inválida."));
      img.onload = () => {
        const escala = Math.min(1, ladoMax / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * escala));
        canvas.height = Math.max(1, Math.round(img.height * escala));
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(original);
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", qualidade));
      };
      img.src = original;
    };
    leitor.readAsDataURL(arquivo);
  });
}

// ---------- Listas ----------

export function paginate<T>(items: T[], page: number, pageSize: number): T[] {
  const start = (page - 1) * pageSize;
  return items.slice(start, start + pageSize);
}
