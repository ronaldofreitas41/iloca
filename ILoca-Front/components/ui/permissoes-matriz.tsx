"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { blocosPendencias, navGroups, permissoesExtras } from "@/lib/common";
import { Input } from "@/components/ui/input";
import type { PermissoesMatrizProps } from "@/lib/types";

/**
 * Editor de permissões no modelo do back-end: cada módulo tem três chaves
 * "modulo" (acessar), "modulo:criar", "modulo:editar" (alterar) e "modulo:excluir" (só para quem for autorizado).
 * O catálogo vem de GET /api/perfis/catalogo; ninguém ganha poder de administrador por aqui.
 */

const rotulos: Record<string, string> = Object.fromEntries(
  navGroups.flatMap((g) => g.items.filter((i) => i.resource && !i.atalho).map((i) => [i.resource as string, i.label.trim()])),
);
Object.assign(rotulos, { configuracoes: "Configurações", ajuda: "Ajuda", tratativas: "Tratativas", nf_e: "NF-e" });

/** Módulo -> grupo do menu lateral (Financeiro, Frota e Manutenção...), para escolher permissões por área. */
const grupoDoModulo: Record<string, string> = Object.fromEntries(
  navGroups.flatMap((g) => g.items.filter((i) => i.resource && !i.atalho).map((i) => [i.resource as string, g.label || "Menu principal"])),
);
const ORDEM_GRUPOS = [...new Set(navGroups.map((g) => g.label || "Menu principal"))];

type Acao = "" | ":criar" | ":editar" | ":excluir";
const ROTULO_ACAO: Record<Acao, string> = { "": "acessar", ":criar": "criar", ":editar": "editar", ":excluir": "excluir" };

const rotuloDe = (modulo: string) => rotulos[modulo] ?? modulo.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

export function PermissoesMatriz({ catalogo, valor, onChange, desabilitado }: PermissoesMatrizProps) {
  const [busca, setBusca] = useState("");
  const modulos = useMemo(() => catalogo.filter((k) => !k.includes(":")).sort((a, b) => rotuloDe(a).localeCompare(rotuloDe(b))), [catalogo]);
  const concedidas = useMemo(() => new Set(valor), [valor]);
  const catalogoSet = useMemo(() => new Set(catalogo), [catalogo]);

  const grupos = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    const mapa = new Map<string, string[]>();
    for (const m of modulos) {
      if (termo && !rotuloDe(m).toLowerCase().includes(termo)) continue;
      const g = grupoDoModulo[m] ?? "Outros";
      mapa.set(g, [...(mapa.get(g) ?? []), m]);
    }
    const ordem = [...ORDEM_GRUPOS, "Outros"];
    return ordem.filter((g) => mapa.has(g)).map((g) => ({ nome: g, modulos: mapa.get(g) as string[] }));
  }, [modulos, busca]);

  /**
   * Ações específicas além de acessar/editar/excluir, tiradas do catálogo do servidor (ex.: "pneus:romaneio",
   * "manutencao:reabrir", "rel:faturamento" no módulo relatórios). O nome vem de permissoesExtras.
   */
  const extrasPorModulo = useMemo(() => {
    const nomes = new Map(Object.values(permissoesExtras).flat().map((e) => [e.chave, e.label]));
    const mapa = new Map<string, { chave: string; label: string }[]>();
    for (const chave of catalogo) {
      if (!chave.includes(":") || chave.endsWith(":criar") || chave.endsWith(":editar") || chave.endsWith(":excluir")) continue;
      const modulo = chave.startsWith("rel:") ? "relatorios" : chave.split(":")[0];
      mapa.set(modulo, [...(mapa.get(modulo) ?? []), { chave, label: nomes.get(chave) ?? chave.split(":")[1].replace(/[_-]/g, " ") }]);
    }
    return mapa;
  }, [catalogo]);
  const extrasDe = (modulo: string) => extrasPorModulo.get(modulo) ?? [];
  const semModulo = (proximo: Set<string>, modulo: string) => {
    proximo.delete(modulo);
    proximo.delete(`${modulo}:criar`);
    proximo.delete(`${modulo}:editar`);
    proximo.delete(`${modulo}:excluir`);
    for (const e of extrasDe(modulo)) proximo.delete(e.chave);
  };

  function alternarExtra(modulo: string, chave: string, marcado: boolean) {
    const proximo = new Set(concedidas);
    if (marcado) {
      proximo.add(chave);
      proximo.add(modulo);
    } else proximo.delete(chave);
    onChange([...proximo]);
  }

  function liberarBloco(chave: string, liberado: boolean) {
    const proximo = new Set(concedidas);
    if (liberado) proximo.delete(chave);
    else proximo.add(chave);
    onChange([...proximo]);
  }

  /** Marcar área libera acessar e criar/editar; excluir continua sendo escolhido módulo a módulo (ou pelo acesso total). */
  function alternarGrupo(lista: string[], marcado: boolean) {
    const proximo = new Set(concedidas);
    for (const m of lista) {
      if (marcado) proximo.add(m);
      else {
        semModulo(proximo, m);
      }
    }
    onChange([...proximo]);
  }

  function alternar(modulo: string, acao: Acao, marcado: boolean) {
    const proximo = new Set(concedidas);
    const chave = modulo + acao;
    if (marcado) {
      proximo.add(chave);
      proximo.add(modulo); // editar/excluir pressupõe poder acessar
    } else {
      proximo.delete(chave);
      if (acao === "") semModulo(proximo, modulo);
    }
    onChange([...proximo]);
  }

  // Libera acessar, criar/editar e excluir em todos os módulos do catálogo (que nunca inclui poderes de ADMIN).
  // "Marcar tudo" libera acessar, criar e editar; excluir é sempre escolhido módulo a módulo (só quem for autorizado).
  const semExcluir = catalogo.filter((c) => !c.endsWith(":excluir"));
  const marcarTudo = () => onChange([...semExcluir]);
  const somenteVer = () => onChange([...modulos]);
  const limpar = () => onChange([]);
  const acessoTotal = semExcluir.length > 0 && semExcluir.every((c) => concedidas.has(c));

  const celula = (modulo: string, acao: Acao) => !catalogoSet.has(modulo + acao) ? null : (
    <input
      type="checkbox"
      className="h-4 w-4 cursor-pointer accent-[var(--color-brand,#f2531b)]"
      aria-label={`${rotuloDe(modulo)} — ${ROTULO_ACAO[acao]}`}
      checked={concedidas.has(modulo + acao)}
      disabled={desabilitado}
      onChange={(e) => alternar(modulo, acao, e.target.checked)}
    />
  );

  return (
    <div className="space-y-3">
      <label className={`flex items-start gap-3 rounded-xl border p-3 ${acessoTotal ? "border-primary bg-primary/5" : "border-border"} ${desabilitado ? "opacity-60" : "cursor-pointer"}`}>
        <input
          type="checkbox"
          className="mt-0.5 h-4 w-4 cursor-pointer accent-[var(--color-brand,#f2531b)]"
          checked={acessoTotal}
          disabled={desabilitado}
          onChange={(e) => (e.target.checked ? marcarTudo() : somenteVer())}
        />
        <span>
          <span className="block text-sm font-semibold">Pode criar e editar em todos os módulos</span>
          <span className="block text-xs text-muted-foreground">
            Libera acessar, criar e editar em todos os módulos sem ser administrador. Excluir não entra aqui: é liberado módulo a módulo,
            só para quem for autorizado, e continua pedindo a senha do usuário. Não dá acesso a usuários nem auditoria.
          </span>
        </span>
      </label>
      {!desabilitado && (
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={somenteVer}>Somente visualizar</Button>
          <Button type="button" variant="outline" size="sm" onClick={marcarTudo}>Marcar tudo</Button>
          <Button type="button" variant="ghost" size="sm" onClick={limpar}>Limpar</Button>
        </div>
      )}
      <Input placeholder="Buscar módulo (ex.: financeiro, manutenção)..." value={busca} onChange={(e) => setBusca(e.target.value)} />
      <div className="max-h-[32rem] overflow-y-auto rounded-xl border border-border">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-muted/80 text-xs uppercase text-muted-foreground backdrop-blur">
            <tr>
              <th className="px-3 py-2 text-left font-semibold">Módulo</th>
              <th className="w-24 px-3 py-2 text-center font-semibold">Acessar</th>
              <th className="w-24 px-3 py-2 text-center font-semibold">Criar</th>
              <th className="w-24 px-3 py-2 text-center font-semibold">Editar</th>
              <th className="w-28 px-3 py-2 text-center font-semibold">Excluir (autorizado)</th>
            </tr>
          </thead>
          <tbody>
            {grupos.map((grupo) => {
              const todos = grupo.modulos.every((m) => concedidas.has(m));
              return [
                <tr key={`g-${grupo.nome}`} className="border-t border-border bg-muted/50">
                  <td className="px-3 py-2 text-xs font-bold uppercase tracking-wide text-foreground" colSpan={4}>{grupo.nome}</td>
                  <td className="px-3 py-2 text-right">
                    {!desabilitado && (
                      <button type="button" className="text-xs font-medium text-primary underline" onClick={() => alternarGrupo(grupo.modulos, !todos)}>
                        {todos ? "Desmarcar área" : "Marcar área"}
                      </button>
                    )}
                  </td>
                </tr>,
                ...grupo.modulos.flatMap((modulo) => [
                  <tr key={modulo} className="border-t border-border">
                    <td className="px-3 py-2 pl-6 font-medium">{rotuloDe(modulo)}</td>
                    <td className="px-3 py-2 text-center">{celula(modulo, "")}</td>
                    <td className="px-3 py-2 text-center">{celula(modulo, ":criar")}</td>
                    <td className="px-3 py-2 text-center">{celula(modulo, ":editar")}</td>
                    <td className="px-3 py-2 text-center">{celula(modulo, ":excluir")}</td>
                  </tr>,
                  ...(modulo === "pendencias" && concedidas.has(modulo)
                    ? [
                        <tr key="blocos-pendencias" className="border-t border-border/50">
                          <td className="px-3 py-2 pl-10" colSpan={5}>
                            <p className="mb-2 text-xs text-muted-foreground">Liberação dos blocos (toque para liberar ou bloquear)</p>
                            <div className="flex flex-wrap gap-2">
                              {blocosPendencias.map((b) => {
                                const liberado = !concedidas.has(b.chave);
                                return (
                                  <Button key={b.chave} type="button" size="sm" variant={liberado ? "default" : "outline"} aria-pressed={liberado} disabled={desabilitado} onClick={() => liberarBloco(b.chave, !liberado)}>
                                    {liberado ? "✓ " : "✕ "}{b.label}
                                  </Button>
                                );
                              })}
                            </div>
                          </td>
                        </tr>,
                      ]
                    : []),
                  ...extrasDe(modulo).map((e) => (
                    <tr key={e.chave} className="border-t border-border/50 text-xs text-muted-foreground">
                      <td className="px-3 py-1 pl-10" colSpan={4}>{e.label}</td>
                      <td className="px-3 py-1 text-center">
                        <input type="checkbox" className="h-4 w-4 cursor-pointer accent-[var(--color-brand,#f2531b)]" aria-label={e.label} checked={concedidas.has(e.chave)} disabled={desabilitado} onChange={(ev) => alternarExtra(modulo, e.chave, ev.target.checked)} />
                      </td>
                    </tr>
                  )),
                ]),
              ];
            })}
            {modulos.length > 0 && grupos.length === 0 && (
              <tr><td colSpan={5} className="px-3 py-6 text-center text-muted-foreground">Nenhum módulo encontrado.</td></tr>
            )}
            {modulos.length === 0 && (
              <tr><td colSpan={5} className="px-3 py-6 text-center text-muted-foreground">Carregando permissões disponíveis...</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
