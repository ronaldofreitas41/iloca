"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import { Menu, RotateCcw, Save, X } from "lucide-react";
import { Sidebar } from "@/components/layout/sidebar";
import { BotaoCamera } from "@/components/ui/botao-camera";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CNPJ_PADRAO } from "@/lib/pdf/empresa";
import { LOGO_PDF } from "@/lib/pdf/marca-dados";
import type { EmpresaGrupo } from "@/lib/types";
import { avisoErro, avisoSucesso, chamarApi, lerImagemComprimida, mensagemErro, normalizarPermissoes } from "@/lib/utils";

/** Cores da iloca: toda empresa nasce com elas. */
const PRIMARIA_ILOCA = "#c43d0b";
const SECUNDARIA_ILOCA = "#0f1b2d";
const TEXTO_RODAPE_ILOCA = "#ffffff";
const HEX = /^#[0-9a-fA-F]{6}$/;

type Identidade = { logo: string; cor_primaria: string; cor_secundaria: string; cor_texto_rodape: string };
type EmpresaConfig = EmpresaGrupo & { cor_texto_rodape?: string | null };

const corOu = (valor: unknown, padrao: string) => (HEX.test(String(valor || "")) ? String(valor).toLowerCase() : padrao);

const identidadeDe = (empresa: EmpresaConfig): Identidade => ({
  logo: empresa.logo || "",
  cor_primaria: HEX.test(String(empresa.cor_primaria || "")) ? String(empresa.cor_primaria).toLowerCase() : PRIMARIA_ILOCA,
  cor_secundaria: HEX.test(String(empresa.cor_secundaria || "")) ? String(empresa.cor_secundaria).toLowerCase() : SECUNDARIA_ILOCA,
  cor_texto_rodape: corOu(empresa.cor_texto_rodape, TEXTO_RODAPE_ILOCA),
});

const PADRAO_ILOCA: Identidade = { logo: "", cor_primaria: PRIMARIA_ILOCA, cor_secundaria: SECUNDARIA_ILOCA, cor_texto_rodape: TEXTO_RODAPE_ILOCA };

/** Contraste (WCAG) entre duas cores #rrggbb: abaixo de 4,5 o texto fica difícil de ler. */
function contraste(a: string, b: string) {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

function podeEditar() {
  try {
    const usuario = JSON.parse(sessionStorage.getItem("mh3_usuario") || "null");
    if (!usuario) return false;
    return String(usuario.perfil).toUpperCase() === "ADMIN" || normalizarPermissoes(usuario.permissoes)["configuracoes:editar"] === true;
  } catch {
    return false;
  }
}

/** Configurações: logo e cores que saem nos PDFs de cada empresa do grupo (padrão: os da iloca). */
export function Configuracoes() {
  const [empresas, setEmpresas] = useState<EmpresaConfig[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [editavel, setEditavel] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  async function carregar() {
    try {
      const resposta = await chamarApi<{ data?: EmpresaConfig[] }>("/api/empresas/emitentes", "GET");
      setEmpresas(resposta.data ?? []);
    } catch (erro) {
      avisoErro(mensagemErro(erro, "Não foi possível carregar as empresas."));
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    setEditavel(podeEditar());
    carregar();
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="fixed inset-y-0 left-0 z-40 hidden md:flex">
        <Sidebar collapsed={sidebarCollapsed} onCollapsedChange={setSidebarCollapsed} />
      </div>
      {menuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMenuOpen(false)} />
          <div className="relative z-10 flex h-full">
            <Sidebar onClose={() => setMenuOpen(false)} />
            <button type="button" onClick={() => setMenuOpen(false)} aria-label="Fechar menu" className="absolute left-[calc(100%+12px)] top-4 rounded-lg bg-card p-2">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}

      <div className={`min-h-screen transition-[padding-left] duration-300 ${sidebarCollapsed ? "md:pl-18" : "md:pl-65"}`}>
        <header className="sticky top-0 z-30 flex min-h-20 items-center gap-3 border-b border-border bg-background/95 px-4 py-4 backdrop-blur sm:px-6 lg:px-9">
          <button type="button" onClick={() => setMenuOpen(true)} aria-label="Abrir menu" className="rounded-xl border border-border bg-card p-2 md:hidden">
            <Menu className="h-4 w-4" />
          </button>
          <h1 className="text-lg font-bold sm:text-2xl">Configurações</h1>
        </header>

        <main className="mx-auto w-full max-w-375 space-y-6 p-4 sm:p-6 lg:p-9">
          <div className="text-sm text-muted-foreground">
            <h2 className="text-base font-semibold text-foreground">Logo e cores dos PDFs</h2>
            <p className="mt-1">
              Toda empresa começa com o logo e as cores da iloca. Altere aqui o que deve sair nos PDFs de cada empresa.
              Sem CNPJ no cadastro da empresa, o rodapé do PDF usa o CNPJ padrão {CNPJ_PADRAO}.
            </p>
            {!editavel && <p className="mt-1 font-medium text-amber-700">Você só pode consultar. Para alterar, peça ao administrador a permissão de editar Configurações.</p>}
          </div>

          {carregando && <p className="text-sm text-muted-foreground">Carregando...</p>}
          {!carregando && empresas.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma empresa encontrada.</p>}
          <div className="grid gap-6 xl:grid-cols-2">
            {empresas.map((empresa, indice) => (
              <CartaoIdentidade key={empresa.id} empresa={empresa} principal={indice === 0} editavel={editavel} onSalvo={carregar} />
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}

function CartaoIdentidade({ empresa, principal, editavel, onSalvo }: { empresa: EmpresaConfig; principal: boolean; editavel: boolean; onSalvo: () => void }) {
  const [form, setForm] = useState<Identidade>(() => identidadeDe(empresa));
  const [salvando, setSalvando] = useState(false);
  const original = identidadeDe(empresa);
  const iguais = (a: Identidade, b: Identidade) => (Object.keys(a) as (keyof Identidade)[]).every((k) => a[k] === b[k]);
  const alterado = !iguais(form, original);
  const ehPadrao = iguais(form, PADRAO_ILOCA);
  const contrasteRodape = contraste(form.cor_secundaria, form.cor_texto_rodape);

  useEffect(() => setForm(identidadeDe(empresa)), [empresa]);

  async function carregarLogo(event: ChangeEvent<HTMLInputElement>) {
    const arquivo = event.target.files?.[0];
    event.target.value = "";
    if (!arquivo) return;
    try {
      const logo = await lerImagemComprimida(arquivo, 800, 0.9);
      setForm((atual) => ({ ...atual, logo }));
    } catch (erro) {
      avisoErro(mensagemErro(erro, "Não foi possível carregar a imagem."));
    }
  }

  async function salvar() {
    if (salvando) return;
    setSalvando(true);
    try {
      await chamarApi(`/api/empresas/grupo/${empresa.id}/identidade`, "PUT", form);
      avisoSucesso("Logo e cores salvos.");
      onSalvo();
    } catch (erro) {
      avisoErro(mensagemErro(erro, "Não foi possível salvar o logo e as cores."));
    } finally {
      setSalvando(false);
    }
  }

  const cores: [keyof Identidade, string][] = [
    ["cor_primaria", "Cor primária (títulos e cabeçalhos)"],
    ["cor_secundaria", "Cor secundária (fundo do rodapé)"],
    ["cor_texto_rodape", "Cor do texto do rodapé"],
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2 text-lg">
          {empresa.nome || empresa.razao_social}
          {principal && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">Principal</span>}
          {ehPadrao && <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">Padrão iloca</span>}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* prévia: cabeçalho e rodapé como saem no PDF */}
        <div className="overflow-hidden rounded-md border border-border bg-white text-[11px] text-neutral-700 shadow-sm" aria-label="Prévia do PDF">
          <div className="flex items-center justify-between gap-3 p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={form.logo || LOGO_PDF} alt="Logo no PDF" className="h-10 max-w-36 object-contain" />
            <span className="text-sm font-bold uppercase" style={{ color: form.cor_primaria }}>Título do documento</span>
          </div>
          <div className="mx-3 h-0.5" style={{ backgroundColor: form.cor_primaria }} />
          <div className="mx-3 mt-2 rounded-sm px-2 py-1 font-semibold text-white" style={{ backgroundColor: form.cor_primaria }}>Cabeçalho de tabela</div>
          <div className="mx-3 mb-3 border-x border-b border-neutral-200 px-2 py-1">Linha da tabela</div>
          <div className="px-3 py-2" style={{ backgroundColor: form.cor_secundaria, color: form.cor_texto_rodape }}>
            {empresa.razao_social || empresa.nome} · CNPJ: {empresa.cnpj || CNPJ_PADRAO}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor={`logo-${empresa.id}`}>Logo do PDF</Label>
          {editavel && (
            <div className="flex flex-wrap items-center gap-2">
              <Input id={`logo-${empresa.id}`} type="file" accept="image/png,image/jpeg,image/webp" onChange={carregarLogo} className="max-w-xs" />
              <BotaoCamera onChange={carregarLogo} />
              {form.logo && (
                <Button type="button" variant="ghost" size="sm" onClick={() => setForm((atual) => ({ ...atual, logo: "" }))}>
                  Usar o logo da iloca
                </Button>
              )}
            </div>
          )}
          <p className="text-xs text-muted-foreground">{form.logo ? "Logo próprio da empresa." : "Usando o logo da iloca."}</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {cores.map(([campo, rotulo]) => (
            <div key={campo} className="space-y-2">
              <Label htmlFor={`${campo}-${empresa.id}`}>{rotulo}</Label>
              <div className="flex items-center gap-2">
                <input
                  id={`${campo}-${empresa.id}`}
                  type="color"
                  disabled={!editavel}
                  className="h-9 w-14 cursor-pointer rounded border border-border bg-transparent p-0.5 disabled:cursor-not-allowed"
                  value={form[campo]}
                  onChange={(event) => setForm((atual) => ({ ...atual, [campo]: event.target.value.toLowerCase() }))}
                />
                <span className="font-mono text-xs text-muted-foreground">{form[campo]}</span>
              </div>
            </div>
          ))}
        </div>
        {contrasteRodape < 4.5 && (
          <p className="text-xs font-medium text-amber-700">
            Pouco contraste entre o fundo e o texto do rodapé: o nome e os dados da empresa podem ficar difíceis de ler no PDF.
          </p>
        )}

        {editavel && (
          <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
            <Button
              type="button"
              variant="outline"
              disabled={ehPadrao}
              onClick={() => setForm(PADRAO_ILOCA)}
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              Restaurar padrão iloca
            </Button>
            <Button type="button" onClick={salvar} disabled={!alterado || salvando}>
              <Save className="mr-2 h-4 w-4" />
              {salvando ? "Salvando..." : "Salvar"}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
