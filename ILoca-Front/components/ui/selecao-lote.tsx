"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Loader2, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TableCell, TableHead } from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { deleteRegistros } from "@/lib/utils";
import { usuarioLogado, usuarioPode } from "@/lib/permissoes-client";

type Id = string | number;

export type SelecaoLote = {
  selecionados: Set<string>;
  quantidade: number;
  marcado: (id: Id) => boolean;
  alternar: (id: Id, marcar?: boolean) => void;
  alternarVarios: (ids: Id[], marcar: boolean) => void;
  limpar: () => void;
};

/**
 * Seleção de várias linhas para excluir de uma vez. `disponiveis` são os ids que a tela mostra hoje
 * (já filtrados): o que sair da lista (filtro, exclusão, recarga) deixa de estar selecionado.
 */
export function useSelecaoLote(disponiveis: readonly Id[]): SelecaoLote {
  const [selecionados, setSelecionados] = useState<Set<string>>(() => new Set());
  const chaveDisponiveis = disponiveis.map(String).join("|");

  useEffect(() => {
    const validos = new Set(chaveDisponiveis ? chaveDisponiveis.split("|") : []);
    setSelecionados((atual) => {
      const proximo = new Set([...atual].filter((id) => validos.has(id)));
      return proximo.size === atual.size ? atual : proximo;
    });
  }, [chaveDisponiveis]);

  const alternar = useCallback((id: Id, marcar?: boolean) => {
    setSelecionados((atual) => {
      const proximo = new Set(atual);
      const chave = String(id);
      if (marcar ?? !proximo.has(chave)) proximo.add(chave);
      else proximo.delete(chave);
      return proximo;
    });
  }, []);

  const alternarVarios = useCallback((ids: Id[], marcar: boolean) => {
    setSelecionados((atual) => {
      const proximo = new Set(atual);
      for (const id of ids) {
        if (marcar) proximo.add(String(id));
        else proximo.delete(String(id));
      }
      return proximo;
    });
  }, []);

  const limpar = useCallback(() => setSelecionados(new Set()), []);

  return useMemo(
    () => ({ selecionados, quantidade: selecionados.size, marcado: (id: Id) => selecionados.has(String(id)), alternar, alternarVarios, limpar }),
    [selecionados, alternar, alternarVarios, limpar],
  );
}

const classeCaixa = "h-4 w-4 cursor-pointer accent-[var(--color-brand,#f2531b)] align-middle";

/** Caixa "selecionar todos" da página atual, no cabeçalho da tabela. */
export function CabecalhoSelecao({ selecao, ids, className }: { selecao: SelecaoLote; ids: readonly Id[]; className?: string }) {
  const marcados = ids.filter((id) => selecao.marcado(id)).length;
  const todos = ids.length > 0 && marcados === ids.length;
  return (
    <TableHead className={className ?? "w-10"}>
      <input
        type="checkbox"
        className={classeCaixa}
        aria-label="Selecionar todos desta página"
        title="Selecionar todos desta página"
        checked={todos}
        ref={(el) => {
          if (el) el.indeterminate = marcados > 0 && !todos;
        }}
        disabled={ids.length === 0}
        onChange={(e) => selecao.alternarVarios([...ids], e.target.checked)}
      />
    </TableHead>
  );
}

/** Caixa de seleção da linha. */
export function CelulaSelecao({ selecao, id, rotulo, className }: { selecao: SelecaoLote; id: Id; rotulo?: string; className?: string }) {
  return (
    <TableCell className={className ?? "w-10"} onClick={(e) => e.stopPropagation()}>
      <input
        type="checkbox"
        className={classeCaixa}
        aria-label={rotulo ? `Selecionar ${rotulo}` : "Selecionar linha"}
        checked={selecao.marcado(id)}
        onChange={(e) => selecao.alternar(id, e.target.checked)}
      />
    </TableCell>
  );
}

/** Caixa de seleção solta, para listas em cartões ou grade (fora de tabela). */
export function CaixaSelecao({ selecao, id, rotulo, className }: { selecao: SelecaoLote; id: Id; rotulo?: string; className?: string }) {
  return (
    <input
      type="checkbox"
      className={`${classeCaixa} ${className ?? ""}`}
      aria-label={rotulo ? `Selecionar ${rotulo}` : "Selecionar"}
      checked={selecao.marcado(id)}
      onClick={(e) => e.stopPropagation()}
      onChange={(e) => selecao.alternar(id, e.target.checked)}
    />
  );
}

/** "Selecionar todos" fora de tabela. */
export function SelecionarTodos({ selecao, ids, className, semTexto }: { selecao: SelecaoLote; ids: readonly Id[]; className?: string; semTexto?: boolean }) {
  const marcados = ids.filter((id) => selecao.marcado(id)).length;
  const todos = ids.length > 0 && marcados === ids.length;
  return (
    <label className={`inline-flex cursor-pointer items-center gap-2 text-xs text-muted-foreground ${className ?? ""}`}>
      <input
        type="checkbox"
        className={classeCaixa}
        checked={todos}
        ref={(el) => {
          if (el) el.indeterminate = marcados > 0 && !todos;
        }}
        disabled={ids.length === 0}
        onChange={(e) => selecao.alternarVarios([...ids], e.target.checked)}
      />
      <span className={semTexto ? "sr-only" : undefined}>Selecionar todos</span>
    </label>
  );
}

/**
 * Barra que aparece com itens selecionados: confirma, pede a senha uma vez e exclui todos.
 * `urlDe` monta o endereço do DELETE de cada id; `aoConcluir` recarrega a lista. O servidor confere a permissão de novo.
 */
export function BarraSelecaoLote({
  selecao,
  urlDe,
  aoConcluir,
  nome = "registro",
  nomePlural,
  modulo,
  acoes,
}: {
  selecao: SelecaoLote;
  urlDe: (id: string) => string;
  aoConcluir: () => void | Promise<void>;
  nome?: string;
  nomePlural?: string;
  /** Chave do módulo (ex.: "clientes"): sem a permissão "modulo:excluir" o botão fica bloqueado. */
  modulo?: string;
  /** Outras ações sobre os selecionados (ex.: "Quitar selecionadas"), antes do botão de excluir. */
  acoes?: ReactNode;
}) {
  const [confirmando, setConfirmando] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  if (selecao.quantidade === 0) return null;
  // lido só com itens marcados (no navegador), então não há diferença entre servidor e cliente
  const permitido = !modulo || usuarioPode(usuarioLogado(), `${modulo}:excluir`);

  const plural = nomePlural ?? `${nome}s`;
  const rotulo = `${selecao.quantidade} ${selecao.quantidade === 1 ? nome : plural}`;

  async function excluir() {
    setConfirmando(false);
    setExcluindo(true);
    try {
      const excluidos = await deleteRegistros([...selecao.selecionados].map(urlDe));
      if (excluidos > 0) {
        selecao.limpar();
        await aoConcluir();
      }
    } finally {
      setExcluindo(false);
    }
  }

  return (
    <>
      <div
        role="region"
        aria-label="Itens selecionados"
        className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm"
      >
        <span className="font-medium">
          {selecao.quantidade === 1 ? "1 selecionado" : `${selecao.quantidade} selecionados`}
        </span>
        <div className="flex gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={selecao.limpar} disabled={excluindo}>
            <X className="mr-1 h-4 w-4" /> Limpar seleção
          </Button>
          {acoes}
          <Button type="button" variant="destructive" size="sm" onClick={() => setConfirmando(true)} disabled={excluindo || !permitido} title={permitido ? undefined : "Seu usuário não tem permissão para excluir neste módulo."}>
            {excluindo ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Trash2 className="mr-1 h-4 w-4" />}
            {excluindo ? "Excluindo..." : permitido ? "Excluir selecionados" : "Sem permissão para excluir"}
          </Button>
        </div>
      </div>
      <AlertDialog open={confirmando} onOpenChange={setConfirmando}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir {rotulo}?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. Sua senha será pedida uma única vez para todos os itens. Os que tiverem
              vínculo com outros lançamentos não serão excluídos e aparecem no aviso ao final.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex justify-end gap-2">
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={excluir} className="bg-destructive text-white hover:bg-destructive/90">
              Excluir {rotulo}
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
