"use client";

import { useState } from "react";
import { ExternalLink, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { PaginaConsultas } from "@/components/modules/consultas-pagina";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { CONSULTAS_PADRAO, ehExterno, urlValida, useConsultas, type Atalho } from "@/lib/consultas";
import { iconesDosAtalhos } from "@/lib/consultas-icones";
import { avisoAtencao, avisoErro, mensagemErro } from "@/lib/utils";

/** Todos os atalhos e o cadastro deles. */
export function ConsultasAtalhos() {
  const { dados, salvar, podeEditar } = useConsultas();
  const [edicao, setEdicao] = useState<Atalho[] | null>(null);
  const icones = iconesDosAtalhos(dados.atalhos);

  const alterar = (indice: number, campo: keyof Atalho, valor: string) =>
    setEdicao((atual) => atual?.map((a, i) => (i === indice ? { ...a, [campo]: valor } : a)) ?? null);

  async function gravar() {
    const atalhos = (edicao || []).map((a) => ({ nome: a.nome.trim(), url: a.url.trim() }));
    if (atalhos.some((a) => !a.nome || !urlValida(a.url))) {
      return avisoAtencao("Cada atalho precisa de um nome e de um endereço começando com https://.");
    }
    try {
      await salvar({ ...dados, atalhos });
      setEdicao(null);
    } catch (erro) {
      avisoErro(mensagemErro(erro, "Não foi possível salvar os atalhos."));
    }
  }

  return (
    <PaginaConsultas titulo="Consultas">
      <p className="text-sm text-muted-foreground">As consultas são feitas nos próprios sites, em uma nova aba.</p>
      {edicao ? (
        <Card>
          <CardHeader><CardTitle>Editar atalhos</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {edicao.map((atalho, indice) => (
              <div key={indice} className="flex flex-col gap-2 sm:flex-row">
                <Input aria-label="Nome da consulta" placeholder="Nome" value={atalho.nome} onChange={(e) => alterar(indice, "nome", e.target.value)} className="sm:w-64" />
                <Input aria-label="Endereço" placeholder="https://" value={atalho.url} onChange={(e) => alterar(indice, "url", e.target.value)} className="flex-1" />
                <Button type="button" variant="ghost" size="icon" aria-label="Remover atalho" onClick={() => setEdicao(edicao.filter((_, i) => i !== indice))}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={() => setEdicao([...edicao, { nome: "", url: "" }])}><Plus className="mr-1 h-4 w-4" /> Nova consulta</Button>
              <Button type="button" variant="ghost" onClick={() => setEdicao(CONSULTAS_PADRAO.atalhos)}>Restaurar padrão</Button>
              <span className="flex-1" />
              <Button type="button" variant="ghost" onClick={() => setEdicao(null)}>Cancelar</Button>
              <Button type="button" onClick={gravar}>Salvar</Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {dados.atalhos.map((atalho, indice) => {
              const Icone = icones[indice];
              return (
              <Link
                key={`${atalho.nome}-${atalho.url}`}
                href={atalho.url}
                {...(ehExterno(atalho.url) ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className={buttonVariants({ variant: "outline", className: "h-14! justify-between" })}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <Icone className="h-5 w-5 shrink-0 text-primary" />
                  <span className="truncate">{atalho.nome}</span>
                </span>
                {ehExterno(atalho.url) && <ExternalLink className="h-4 w-4 text-muted-foreground" />}
              </Link>
              );
            })}
          </div>
          {podeEditar && <Button type="button" variant="outline" onClick={() => setEdicao(dados.atalhos)}>Editar atalhos</Button>}
        </>
      )}
    </PaginaConsultas>
  );
}
