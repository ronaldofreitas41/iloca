import type { PlanosCatalogo } from "@/lib/types";

/** Funções do sistema agrupadas, para marcar o que um plano libera. Com `padrao`, sinaliza o que difere dele. */
export function FuncoesPlano({ funcoes, marcadas, padrao, onChange }: {
  funcoes: PlanosCatalogo["funcoes"];
  marcadas: string[];
  padrao?: string[];
  onChange: (marcadas: string[]) => void;
}) {
  const grupos = [...new Set(funcoes.map((f) => f.grupo))];
  const alternar = (ids: string[], liberar: boolean) =>
    onChange(liberar ? [...new Set([...marcadas, ...ids])] : marcadas.filter((id) => !ids.includes(id)));

  return (
    <div className="space-y-3">
      {grupos.map((grupo) => {
        const doGrupo = funcoes.filter((f) => f.grupo === grupo);
        const todas = doGrupo.every((f) => marcadas.includes(f.id));
        return (
          <fieldset key={grupo}>
            <legend className="mb-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              {grupo}
              <button type="button" className="ml-2 font-medium normal-case tracking-normal text-primary hover:underline" onClick={() => alternar(doGrupo.map((f) => f.id), !todas)}>
                {todas ? "desmarcar" : "marcar todas"}
              </button>
            </legend>
            <div className="grid gap-x-4 sm:grid-cols-2">
              {doGrupo.map((f) => {
                const marcada = marcadas.includes(f.id);
                return (
                  <label key={f.id} className="flex cursor-pointer items-start gap-2 py-1 text-sm">
                    <input
                      type="checkbox"
                      className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--color-brand,#f2531b)]"
                      checked={marcada}
                      onChange={(e) => alternar([f.id], e.target.checked)}
                    />
                    <span>
                      {f.nome}
                      {padrao && marcada !== padrao.includes(f.id) && <span className="ml-1 text-xs text-primary">{marcada ? "(extra)" : "(retirado)"}</span>}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}
