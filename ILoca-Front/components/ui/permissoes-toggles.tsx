"use client";

import { useMemo, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { navGroups, permissoesExtras } from "@/lib/common";
import type { Permissoes } from "@/lib/types";

interface PermissoesTogglesProps {
  permissoes: Permissoes;
  onChange: (permissoes: Permissoes) => void;
}

const acoesGenericas = [
  { sufixo: "", label: "Acesso" },
  { sufixo: ":editar", label: "Editar" },
  { sufixo: ":excluir", label: "Excluir" },
];

/** Chaves de um módulo: acesso + (extras específicos ou editar/excluir genéricos). */
function chavesDoModulo(resource: string) {
  const extras = permissoesExtras[resource];
  return extras
    ? [resource, ...extras.map((extra) => extra.chave)]
    : acoesGenericas.map(({ sufixo }) => `${resource}${sufixo}`);
}

export function PermissoesToggles({ permissoes, onChange }: PermissoesTogglesProps) {
  const [busca, setBusca] = useState("");
  const [abertos, setAbertos] = useState<Set<string>>(new Set());

  function alterarPermissoes(chaves: string[], valor: boolean) {
    onChange({
      ...permissoes,
      ...Object.fromEntries(chaves.map((chave) => [chave, valor])),
    });
  }

  const termo = busca.trim().toLowerCase();

  const grupos = useMemo(
    () =>
      navGroups
        .map((grupo) => {
          const todos = grupo.items.filter((item) => item.resource);
          const visiveis = termo
            ? todos.filter((item) => item.label.trim().toLowerCase().includes(termo))
            : todos;
          return { grupo, todos, visiveis };
        })
        .filter(({ todos }) => todos.length > 0),
    [termo],
  );

  const todasAsChaves = grupos.flatMap(({ todos }) => todos.flatMap((item) => chavesDoModulo(item.resource as string)));
  const ativas = todasAsChaves.filter((chave) => permissoes[chave] === true).length;

  const alternarGrupo = (label: string) =>
    setAbertos((atual) => {
      const novo = new Set(atual);
      if (novo.has(label)) novo.delete(label);
      else novo.add(label);
      return novo;
    });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-52 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar módulo..."
            className="h-9 pl-9"
            aria-label="Buscar módulo"
          />
        </div>
        <span className="rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">
          {ativas} de {todasAsChaves.length} permissões ativas
        </span>
        <button
          type="button"
          className="text-xs font-medium text-primary hover:underline"
          onClick={() => setAbertos(new Set(grupos.map(({ grupo }) => grupo.label)))}
        >
          Expandir tudo
        </button>
        <button
          type="button"
          className="text-xs font-medium text-primary hover:underline"
          onClick={() => setAbertos(new Set())}
        >
          Recolher tudo
        </button>
      </div>

      <div className="max-h-[62vh] space-y-2 overflow-y-auto pr-1">
        {grupos.map(({ grupo, todos, visiveis }) => {
          if (termo && visiveis.length === 0) return null;
          const chavesDoBloco = todos.flatMap((item) => chavesDoModulo(item.resource as string));
          const blocoMarcado = chavesDoBloco.every((chave) => permissoes[chave] === true);
          const ativasDoBloco = chavesDoBloco.filter((chave) => permissoes[chave] === true).length;
          const aberto = termo ? true : abertos.has(grupo.label);
          const idBloco = `permissao-bloco-${grupo.label}`;

          return (
            <section key={grupo.label} className="rounded-xl border border-border bg-card">
              <div className="flex items-center justify-between gap-3 px-3 py-2.5">
                <button
                  type="button"
                  onClick={() => alternarGrupo(grupo.label)}
                  className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  aria-expanded={aberto}
                >
                  <ChevronDown className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${aberto ? "" : "-rotate-90"}`} />
                  <span className="truncate text-sm font-semibold uppercase tracking-wide text-primary">{grupo.label}</span>
                  <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                    {ativasDoBloco}/{chavesDoBloco.length}
                  </span>
                </button>
                <label htmlFor={idBloco} className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
                  Marcar bloco
                  <Switch
                    id={idBloco}
                    aria-label={`Marcar todo o bloco ${grupo.label}`}
                    checked={blocoMarcado}
                    onCheckedChange={(novoValor) => alterarPermissoes(chavesDoBloco, novoValor)}
                  />
                </label>
              </div>

              {aberto && (
                <div className="grid grid-cols-1 gap-2 border-t border-border p-3 lg:grid-cols-2">
                  {visiveis.map(({ resource, label }) => {
                    const recurso = resource as string;
                    const nomeModulo = label.trim();
                    const extras = permissoesExtras[recurso];

                    if (extras) {
                      return (
                        <div key={recurso} className="space-y-2 rounded-lg border border-border bg-background px-3 py-2.5 lg:col-span-2">
                          <div className="flex items-center justify-between gap-3">
                            <label htmlFor={`permissao-${recurso}`} className="text-sm font-medium">{nomeModulo}</label>
                            <label className="flex items-center gap-2 text-xs text-muted-foreground">
                              Acesso
                              <Switch
                                id={`permissao-${recurso}`}
                                aria-label={`Acesso - ${nomeModulo}`}
                                checked={permissoes[recurso] === true}
                                onCheckedChange={(novoValor) => alterarPermissoes([recurso], novoValor)}
                              />
                            </label>
                          </div>
                          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 xl:grid-cols-3">
                            {extras.map(({ chave, label: acao }) => (
                              <label
                                key={chave}
                                htmlFor={`permissao-${chave}`}
                                className="flex items-center justify-between gap-2 rounded-md bg-muted/40 px-2.5 py-1.5 text-xs"
                              >
                                <span className="truncate">{acao}</span>
                                <Switch
                                  id={`permissao-${chave}`}
                                  aria-label={`${acao} - ${nomeModulo}`}
                                  checked={permissoes[chave] === true}
                                  onCheckedChange={(novoValor) => alterarPermissoes([chave], novoValor)}
                                />
                              </label>
                            ))}
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div key={recurso} className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background px-3 py-2">
                        <span className="min-w-0 truncate text-sm">{nomeModulo}</span>
                        <div className="flex shrink-0 items-center gap-3">
                          {acoesGenericas.map(({ sufixo, label: acao }) => {
                            const nome = `${recurso}${sufixo}`;
                            return (
                              <label key={nome} htmlFor={`permissao-${nome}`} className="flex flex-col items-center gap-0.5">
                                <span className="text-[10px] text-muted-foreground">{acao}</span>
                                <Switch
                                  id={`permissao-${nome}`}
                                  aria-label={`${acao} - ${nomeModulo}`}
                                  checked={permissoes[nome] === true}
                                  onCheckedChange={(novoValor) => alterarPermissoes([nome], novoValor)}
                                />
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
        {termo && grupos.every(({ visiveis }) => visiveis.length === 0) && (
          <p className="py-6 text-center text-sm text-muted-foreground">Nenhum módulo encontrado.</p>
        )}
      </div>
    </div>
  );
}
