"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import {
  definirEmpresaDoPdf,
  definirIncluirFotosNoPdf,
  empresaDoPdf,
  incluirFotosNoPdf,
  registerOrientacaoPdfHandler,
} from "@/lib/pdf/orientacao";
import type { OrientacaoPdf, OpcoesModalPdf, EmpresaOption } from "@/lib/types";

const CHAVE_PREFERENCIA = "pdf-orientacao";

const OPCOES: { valor: OrientacaoPdf; rotulo: string; largura: string; altura: string }[] = [
  { valor: "landscape", rotulo: "Paisagem", largura: "w-14", altura: "h-10" },
  { valor: "portrait", rotulo: "Retrato", largura: "w-10", altura: "h-14" },
];

function lerPreferencia(): OrientacaoPdf {
  try {
    return window.localStorage.getItem(CHAVE_PREFERENCIA) === "portrait" ? "portrait" : "landscape";
  } catch {
    return "landscape";
  }
}

/** Modal único usado por todos os downloads de PDF para escolher paisagem ou retrato. */
export function OrientacaoPdfProvider({ children }: { children: React.ReactNode }) {
  const [aberto, setAberto] = useState(false);
  const [escolha, setEscolha] = useState<OrientacaoPdf>("landscape");
  const [mostrarFotos, setMostrarFotos] = useState(false);
  const [comFotos, setComFotos] = useState(true);
  const resolverRef = useRef<((orientacao: OrientacaoPdf | null) => void) | null>(null);
  const comFotosRef = useRef(true);
  const mostrarFotosRef = useRef(false);
  const [empresas, setEmpresas] = useState<EmpresaOption[]>([]);
  const [empresaId, setEmpresaId] = useState("");
  const [carregandoEmpresas, setCarregandoEmpresas] = useState(false);

  const concluir = useCallback((orientacao: OrientacaoPdf | null) => {
    const resolver = resolverRef.current;
    resolverRef.current = null;
    setAberto(false);
    if (orientacao && mostrarFotosRef.current) definirIncluirFotosNoPdf(comFotosRef.current);
    if (orientacao) {
      try {
        window.localStorage.setItem(CHAVE_PREFERENCIA, orientacao);
      } catch {
        // Sem armazenamento, a escolha só vale para este PDF.
      }
    }
    resolver?.(orientacao);
  }, []);

  const abrir = useCallback((resolver: (orientacao: OrientacaoPdf | null) => void, opcoes?: OpcoesModalPdf) => {
    if (resolverRef.current) {
      resolver(null);
      return;
    }
    resolverRef.current = resolver;
    mostrarFotosRef.current = !!opcoes?.fotos;
    comFotosRef.current = incluirFotosNoPdf();
    setMostrarFotos(!!opcoes?.fotos);
    setComFotos(comFotosRef.current);
    setEscolha(lerPreferencia());
    setEmpresas([]);
    setCarregandoEmpresas(!!opcoes?.empresa);
    if (opcoes?.empresa) {
      fetch("/api/empresas/emitentes", { credentials: "include" })
        .then((r) => r.json())
        .then((corpo) => {
          const lista: EmpresaOption[] = (Array.isArray(corpo) ? corpo : corpo?.data) ?? [];
          const salva = lista.find((item) => String(item.id) === empresaDoPdf()) ?? lista[0];
          setEmpresas(lista);
          setEmpresaId(salva ? String(salva.id) : "");
        })
        // sem a lista, o gerador avisa que não conseguiu carregar a empresa
        .catch(() => setEmpresas([]))
        .finally(() => setCarregandoEmpresas(false));
    }
    setAberto(true);
  }, []);

  function gerar(orientacao: OrientacaoPdf) {
    if (empresas.length > 0) definirEmpresaDoPdf(empresaId);
    concluir(orientacao);
  }

  useEffect(() => registerOrientacaoPdfHandler(abrir), [abrir]);
  useEffect(() => () => resolverRef.current?.(null), []);

  return (
    <>
      {children}
      <Dialog open={aberto} onOpenChange={(novoEstado) => !novoEstado && concluir(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Orientação do PDF</DialogTitle>
            <DialogDescription>Escolha como a página será montada.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Orientação do PDF">
            {OPCOES.map((opcao) => (
              <button
                key={opcao.valor}
                type="button"
                role="radio"
                aria-checked={escolha === opcao.valor}
                onClick={() => setEscolha(opcao.valor)}
                onDoubleClick={() => !carregandoEmpresas && gerar(opcao.valor)}
                className={cn(
                  "flex flex-col items-center justify-center gap-2 rounded-lg border p-4 text-sm font-medium transition-colors",
                  escolha === opcao.valor
                    ? "border-primary bg-primary/5 text-primary"
                    : "border-border text-muted-foreground hover:bg-muted",
                )}
              >
                <span className="flex h-14 items-center justify-center">
                  <span className={cn("rounded-sm border-2 border-current", opcao.largura, opcao.altura)} />
                </span>
                {opcao.rotulo}
              </button>
            ))}
          </div>
          {empresas.length > 1 && (
            <label className="flex flex-col gap-1 text-sm">
              Empresa do documento
              <select
                value={empresaId}
                onChange={(e) => setEmpresaId(e.target.value)}
                className="h-10 rounded-md border border-border bg-input px-2"
              >
                {empresas.map((item) => (
                  <option key={item.id} value={String(item.id)}>
                    {item.razao_social || item.nome}
                  </option>
                ))}
              </select>
            </label>
          )}
          {mostrarFotos && (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={comFotos}
                onChange={(e) => {
                  comFotosRef.current = e.target.checked;
                  setComFotos(e.target.checked);
                }}
              />
              Incluir fotos no PDF
            </label>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => concluir(null)}>
              Cancelar
            </Button>
            <Button type="button" autoFocus disabled={carregandoEmpresas} onClick={() => gerar(escolha)}>
              Gerar PDF
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
