"use client";

import { Button } from "@/components/ui/button";
import { FuncoesPlano } from "@/components/ui/funcoes-plano";
import { Label } from "@/components/ui/label";
import type { PlanosCatalogo } from "@/lib/types";

/**
 * Plano da empresa e as funções que ele libera (tela do SUPER_ADMIN). Escolher o plano marca o padrão dele; dá para
 * liberar ou bloquear função por função, e "Voltar ao padrão" desfaz os ajustes.
 */
export function PlanoEmpresa({ catalogo, plano, funcoes, exigirPlano, onChange }: {
  catalogo: PlanosCatalogo;
  plano: string;
  funcoes: string[];
  exigirPlano: boolean;
  onChange: (plano: string, funcoes: string[]) => void;
}) {
  const atual = catalogo.planos.find((p) => p.id === plano);
  const padrao = new Set(atual?.funcoes ?? []);
  const marcadas = new Set(funcoes);
  const ajustado = atual !== undefined && (padrao.size !== marcadas.size || [...padrao].some((f) => !marcadas.has(f)));

  return (
    <div className="space-y-3 rounded-xl border border-border p-4 sm:col-span-2">
      <div className="space-y-2">
        <Label htmlFor="empresa-plano">Plano {exigirPlano && "*"}</Label>
        <select
          id="empresa-plano"
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
          value={plano}
          onChange={(e) => onChange(e.target.value, catalogo.planos.find((p) => p.id === e.target.value)?.funcoes ?? [])}
        >
          <option value="" disabled={exigirPlano}>{exigirPlano ? "Selecione o plano..." : "Sem plano definido (acesso a tudo)"}</option>
          {catalogo.planos.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nome}{p.usuarios_inclusos ? ` (${p.usuarios_inclusos} ${p.usuarios_inclusos === 1 ? "usuário" : "usuários"})` : p.funcoes.length === catalogo.funcoes.length ? " (todos os módulos)" : ""}
            </option>
          ))}
        </select>
        <p className="text-xs text-muted-foreground">
          Módulo fora do plano some do menu e é recusado mesmo pelo endereço direto. A mudança vale no próximo login de cada usuário (a sessão dura no máximo 1 hora).
        </p>
      </div>

      {atual && (
        <details className="rounded-lg border border-border">
          <summary className="cursor-pointer px-3 py-2 text-sm font-medium">
            Funções liberadas: {marcadas.size} de {catalogo.funcoes.length}{ajustado && " (ajustado)"}
          </summary>
          <div className="space-y-3 border-t border-border p-3">
            {ajustado && (
              <Button type="button" variant="outline" size="sm" onClick={() => onChange(plano, atual.funcoes)}>Voltar ao padrão do {atual.nome}</Button>
            )}
            <FuncoesPlano funcoes={catalogo.funcoes} marcadas={funcoes} padrao={atual.funcoes} onChange={(novas) => onChange(plano, novas)} />
          </div>
        </details>
      )}
    </div>
  );
}
