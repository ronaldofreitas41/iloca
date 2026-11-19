"use client";

import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { navGroups } from "@/lib/common";

/**
 * Editor de permissões no modelo do back-end: cada módulo tem três chaves
 * "modulo" (acessar), "modulo:editar" (criar/alterar) e "modulo:excluir".
 * O catálogo vem de GET /api/perfis/catalogo; ninguém ganha poder de administrador por aqui.
 */

const rotulos: Record<string, string> = Object.fromEntries(
  navGroups.flatMap((g) => g.items.filter((i) => i.resource).map((i) => [i.resource as string, i.label.trim()])),
);
Object.assign(rotulos, { configuracoes: "Configurações", ajuda: "Ajuda", tratativas: "Tratativas", nf_e: "NF-e" });

const rotuloDe = (modulo: string) => rotulos[modulo] ?? modulo.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

interface Props {
  /** Todas as chaves que podem ser concedidas (GET /api/perfis/catalogo). */
  catalogo: string[];
  /** Chaves concedidas. */
  valor: string[];
  onChange: (valor: string[]) => void;
  desabilitado?: boolean;
}

export function PermissoesMatriz({ catalogo, valor, onChange, desabilitado }: Props) {
  const modulos = useMemo(() => catalogo.filter((k) => !k.includes(":")).sort((a, b) => rotuloDe(a).localeCompare(rotuloDe(b))), [catalogo]);
  const concedidas = useMemo(() => new Set(valor), [valor]);

  function alternar(modulo: string, acao: "" | ":editar" | ":excluir", marcado: boolean) {
    const proximo = new Set(concedidas);
    const chave = modulo + acao;
    if (marcado) {
      proximo.add(chave);
      proximo.add(modulo); // editar/excluir pressupõe poder acessar
    } else {
      proximo.delete(chave);
      if (acao === "") {
        proximo.delete(`${modulo}:editar`);
        proximo.delete(`${modulo}:excluir`);
      }
    }
    onChange([...proximo]);
  }

  const marcarTudo = () => onChange([...catalogo]);
  const somenteVer = () => onChange([...modulos]);
  const limpar = () => onChange([]);

  const celula = (modulo: string, acao: "" | ":editar" | ":excluir") => (
    <input
      type="checkbox"
      className="h-4 w-4 cursor-pointer accent-[var(--color-brand,#f2531b)]"
      aria-label={`${rotuloDe(modulo)} — ${acao === "" ? "acessar" : acao === ":editar" ? "criar/editar" : "excluir"}`}
      checked={concedidas.has(modulo + acao)}
      disabled={desabilitado}
      onChange={(e) => alternar(modulo, acao, e.target.checked)}
    />
  );

  return (
    <div className="space-y-3">
      {!desabilitado && (
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={somenteVer}>Somente visualizar</Button>
          <Button type="button" variant="outline" size="sm" onClick={marcarTudo}>Marcar tudo</Button>
          <Button type="button" variant="ghost" size="sm" onClick={limpar}>Limpar</Button>
        </div>
      )}
      <div className="max-h-96 overflow-y-auto rounded-xl border border-border">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-muted/80 text-xs uppercase text-muted-foreground backdrop-blur">
            <tr>
              <th className="px-3 py-2 text-left font-semibold">Módulo</th>
              <th className="w-24 px-3 py-2 text-center font-semibold">Acessar</th>
              <th className="w-24 px-3 py-2 text-center font-semibold">Criar/editar</th>
              <th className="w-24 px-3 py-2 text-center font-semibold">Excluir</th>
            </tr>
          </thead>
          <tbody>
            {modulos.map((modulo) => (
              <tr key={modulo} className="border-t border-border">
                <td className="px-3 py-2 font-medium">{rotuloDe(modulo)}</td>
                <td className="px-3 py-2 text-center">{celula(modulo, "")}</td>
                <td className="px-3 py-2 text-center">{celula(modulo, ":editar")}</td>
                <td className="px-3 py-2 text-center">{celula(modulo, ":excluir")}</td>
              </tr>
            ))}
            {modulos.length === 0 && (
              <tr><td colSpan={4} className="px-3 py-6 text-center text-muted-foreground">Carregando permissões disponíveis...</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
