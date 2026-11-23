"use client";

import type { ReactNode } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export type CampoConsulta = { rotulo: string; valor: ReactNode };
export type SecaoConsulta = { titulo?: string; campos: CampoConsulta[]; tabela?: { colunas: string[]; linhas: ReactNode[][] } };

const vazio = (v: ReactNode) => v === null || v === undefined || v === "" || v === false;

/** Consulta rápida (somente leitura) de um registro, sem precisar gerar PDF. */
export function ConsultaDialog({
  aberto,
  onFechar,
  titulo,
  descricao,
  secoes,
}: {
  aberto: boolean;
  onFechar: () => void;
  titulo: string;
  descricao?: string;
  secoes: SecaoConsulta[];
}) {
  return (
    <Dialog open={aberto} onOpenChange={(a) => !a && onFechar()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto bg-card sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          {descricao && <DialogDescription>{descricao}</DialogDescription>}
        </DialogHeader>
        <div className="space-y-5">
          {secoes.map((secao, i) => {
            const campos = secao.campos.filter((c) => !vazio(c.valor));
            if (campos.length === 0 && !secao.tabela?.linhas.length) return null;
            return (
              <section key={i} className="space-y-2">
                {secao.titulo && <h3 className="text-xs font-bold uppercase tracking-wider text-primary">{secao.titulo}</h3>}
                {campos.length > 0 && (
                  <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
                    {campos.map((c) => (
                      <div key={c.rotulo} className="min-w-0">
                        <dt className="text-xs text-muted-foreground">{c.rotulo}</dt>
                        <dd className="whitespace-pre-wrap break-words text-sm font-medium">{c.valor}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                {secao.tabela && secao.tabela.linhas.length > 0 && (
                  <div className="overflow-x-auto rounded-lg border border-border">
                    <table className="w-full text-sm">
                      <thead className="bg-muted/60 text-xs uppercase text-muted-foreground">
                        <tr>{secao.tabela.colunas.map((c) => <th key={c} className="px-3 py-2 text-left font-semibold">{c}</th>)}</tr>
                      </thead>
                      <tbody>
                        {secao.tabela.linhas.map((linha, j) => (
                          <tr key={j} className="border-t border-border">
                            {linha.map((cel, k) => <td key={k} className="px-3 py-2">{cel}</td>)}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            );
          })}
        </div>
        <div className="flex justify-end">
          <Button variant="outline" onClick={onFechar}>Fechar</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Botão de lupa padrão para abrir a consulta. */
export function BotaoLupa({ onClick, titulo = "Consultar" }: { onClick: () => void; titulo?: string }) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      title={titulo}
      aria-label={titulo}
      className="h-8 w-8 text-slate-600 hover:bg-slate-100 hover:text-slate-700"
      onClick={onClick}
    >
      <Search className="h-4 w-4" />
    </Button>
  );
}
