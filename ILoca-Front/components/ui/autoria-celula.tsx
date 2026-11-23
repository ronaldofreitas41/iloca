import { formatDate } from "@/lib/utils";
import type { Autoria } from "@/lib/use-autoria";

/** Mostra "criado por" e, se houver, "alterado por" de um registro. */
export function AutoriaCelula({ autoria }: { autoria?: Autoria }) {
  if (!autoria?.criadoPor) return <span className="text-xs text-muted-foreground">-</span>;
  return (
    <div className="text-xs leading-tight">
      <div className="font-medium">{autoria.criadoPor}</div>
      <div className="text-muted-foreground">{formatDate(autoria.criadoEm)}</div>
      {autoria.alteradoPor && (
        <div className="mt-0.5 text-muted-foreground" title={`Última alteração em ${formatDate(autoria.alteradoEm)}`}>
          alt.: {autoria.alteradoPor}
        </div>
      )}
    </div>
  );
}
