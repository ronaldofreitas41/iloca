"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { PaginaConsultas } from "@/components/modules/consultas-pagina";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UFS, ehExterno, useConsultas } from "@/lib/consultas";
import { avisoAtencao, avisoErro, mensagemErro } from "@/lib/utils";

export function ConsultasDebitos() {
  const { dados, salvar, podeEditar } = useConsultas();
  const [uf, setUf] = useState("");
  const [endereco, setEndereco] = useState("");
  const atual = uf ? dados.detran[uf] : "";

  async function gravar() {
    if (!ehExterno(endereco.trim())) return avisoAtencao("Informe um endereço começando com https://.");
    try {
      await salvar({ ...dados, detran: { ...dados.detran, [uf]: endereco.trim() } });
      setEndereco("");
    } catch (erro) {
      avisoErro(mensagemErro(erro, "Não foi possível salvar o endereço."));
    }
  }

  return (
    <PaginaConsultas titulo="Débitos de veículos">
      <p className="text-sm text-muted-foreground">Escolha o estado para abrir o portal do DETRAN ou da SEFAZ.</p>
      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="space-y-1 sm:w-48">
            <Label htmlFor="uf">Estado</Label>
            <select id="uf" value={uf} onChange={(e) => { setUf(e.target.value); setEndereco(""); }} className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
              <option value="">Selecione</option>
              {UFS.map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
          </div>
          {atual && ehExterno(atual) && (
            <>
              <a href={atual} target="_blank" rel="noopener noreferrer" className={buttonVariants()}>
                Abrir portal de {uf} <ExternalLink className="h-4 w-4" />
              </a>
              <p className="break-all text-xs text-muted-foreground">{atual}</p>
            </>
          )}
          {uf && podeEditar && (
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input aria-label="Novo endereço do portal" placeholder="Trocar o endereço deste estado (https://)" value={endereco} onChange={(e) => setEndereco(e.target.value)} />
              <Button type="button" variant="outline" onClick={gravar} disabled={!endereco.trim()}>Salvar endereço</Button>
            </div>
          )}
        </CardContent>
      </Card>
    </PaginaConsultas>
  );
}
