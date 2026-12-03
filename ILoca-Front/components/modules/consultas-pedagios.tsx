"use client";

import { useState, type FormEvent } from "react";
import { ExternalLink, Plus, Trash2 } from "lucide-react";
import { PaginaConsultas } from "@/components/modules/consultas-pagina";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UFS, URL_FREE_FLOW_ANTT, ehExterno, useConsultas, type Trecho } from "@/lib/consultas";
import { avisoAtencao, avisoErro, mensagemErro } from "@/lib/utils";

const VAZIO: Trecho = { rodovia: "", uf: "", trecho: "", concessionaria: "", situacao: "", url: "" };
const CLASSE_SELECT = "flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm";
/** "br 381", "BR-381" e "BR381" são a mesma rodovia. */
const chave = (texto: string) => texto.toUpperCase().replace(/[^A-Z0-9]/g, "");

export function ConsultasPedagios() {
  const { dados, salvar, podeEditar } = useConsultas();
  const [rodovia, setRodovia] = useState("");
  const [uf, setUf] = useState("");
  const [busca, setBusca] = useState<{ rodovia: string; uf: string } | null>(null);
  const [novo, setNovo] = useState<Trecho>(VAZIO);
  const [editando, setEditando] = useState<number | null>(null);

  const resultado = dados.trechos
    .map((trecho, indice) => ({ trecho, indice }))
    .filter(({ trecho }) => !busca || (chave(trecho.rodovia).includes(chave(busca.rodovia)) && (!busca.uf || trecho.uf === busca.uf)));

  function buscar(event: FormEvent) {
    event.preventDefault();
    if (!rodovia.trim()) return avisoAtencao("Informe a rodovia. Ex.: BR-381.");
    setBusca({ rodovia, uf });
  }

  async function gravar(trechos: Trecho[]) {
    try {
      await salvar({ ...dados, trechos });
      setNovo(VAZIO);
      setEditando(null);
    } catch (erro) {
      avisoErro(mensagemErro(erro, "Não foi possível salvar o trecho."));
    }
  }

  function salvarTrecho() {
    const trecho = { ...novo, rodovia: novo.rodovia.trim().toUpperCase(), url: novo.url.trim() };
    if (!trecho.rodovia || !trecho.concessionaria.trim() || !trecho.situacao.trim()) {
      return avisoAtencao("Informe a rodovia, a concessionária e a situação do Free Flow.");
    }
    if (!ehExterno(trecho.url)) return avisoAtencao("Informe o endereço de consulta por placa, começando com https://.");
    void gravar(editando === null ? [...dados.trechos, trecho] : dados.trechos.map((t, i) => (i === editando ? trecho : t)));
  }

  const campo = (nome: keyof Trecho, rotulo: string, dica: string) => (
    <div className="space-y-1">
      <Label htmlFor={`trecho-${nome}`}>{rotulo}</Label>
      <Input id={`trecho-${nome}`} placeholder={dica} value={novo[nome]} onChange={(e) => setNovo({ ...novo, [nome]: e.target.value })} />
    </div>
  );

  return (
    <PaginaConsultas titulo="Pedágios / Free Flow">
      <p className="text-sm text-muted-foreground">
        Free Flow é o pedágio eletrônico sem cancela: a cobrança é identificada pela placa ou TAG do veículo.
      </p>
      <Card>
        <CardContent className="pt-6">
          <form onSubmit={buscar} className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1 space-y-1">
              <Label htmlFor="rodovia">Rodovia</Label>
              <Input id="rodovia" placeholder="Ex.: BR-381" value={rodovia} onChange={(e) => setRodovia(e.target.value)} />
            </div>
            <div className="space-y-1 sm:w-40">
              <Label htmlFor="uf">Estado (opcional)</Label>
              <select id="uf" value={uf} onChange={(e) => setUf(e.target.value)} className={CLASSE_SELECT}>
                <option value="">Todos</option>
                {UFS.map((u) => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
            <Button type="submit">Buscar</Button>
            {busca && <Button type="button" variant="ghost" onClick={() => { setBusca(null); setRodovia(""); setUf(""); }}>Limpar</Button>}
          </form>
        </CardContent>
      </Card>

      {resultado.map(({ trecho, indice }) => (
        <Card key={indice}>
          <CardContent className="flex flex-col gap-3 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-sm">
              <p className="font-semibold">{trecho.rodovia}{trecho.uf && ` · ${trecho.uf}`}{trecho.trecho && ` · ${trecho.trecho}`}</p>
              <p className="text-muted-foreground">Concessionária: {trecho.concessionaria}</p>
              <p className="text-muted-foreground">Free Flow: {trecho.situacao}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {ehExterno(trecho.url) && (
                <a href={trecho.url} target="_blank" rel="noopener noreferrer" className={buttonVariants({ size: "sm" })}>
                  Consultar pela placa <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
              {podeEditar && (
                <>
                  <Button type="button" size="sm" variant="outline" onClick={() => { setNovo(trecho); setEditando(indice); }}>Editar</Button>
                  <Button type="button" size="sm" variant="ghost" aria-label="Remover trecho" onClick={() => void gravar(dados.trechos.filter((_, i) => i !== indice))}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </>
              )}
            </div>
          </CardContent>
        </Card>
      ))}

      {resultado.length === 0 && (
        <p className="text-sm text-muted-foreground">
          {busca ? "Este trecho não está no cadastro do iLoca. Isso não quer dizer que não haja pedágio: confira no portal da ANTT." : "Nenhum trecho cadastrado ainda."}
        </p>
      )}
      <a href={URL_FREE_FLOW_ANTT} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline" })}>
        Portal da ANTT sobre Free Flow <ExternalLink className="h-4 w-4" />
      </a>

      {podeEditar && (
        <Card>
          <CardHeader><CardTitle>{editando === null ? "Cadastrar trecho" : "Editar trecho"}</CardTitle></CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            {campo("rodovia", "Rodovia *", "BR-381")}
            <div className="space-y-1">
              <Label htmlFor="trecho-uf">Estado</Label>
              <select id="trecho-uf" value={novo.uf} onChange={(e) => setNovo({ ...novo, uf: e.target.value })} className={CLASSE_SELECT}>
                <option value="">Não informado</option>
                {UFS.map((u) => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
            {campo("trecho", "Trecho", "Cidade A – Cidade B")}
            {campo("concessionaria", "Concessionária *", "Nome da concessionária")}
            {campo("situacao", "Situação do Free Flow *", "Em operação, previsto...")}
            {campo("url", "Endereço da consulta por placa *", "https://")}
            <div className="flex justify-end gap-2 sm:col-span-2">
              {editando !== null && <Button type="button" variant="ghost" onClick={() => { setNovo(VAZIO); setEditando(null); }}>Cancelar</Button>}
              <Button type="button" onClick={salvarTrecho}><Plus className="mr-1 h-4 w-4" /> Salvar trecho</Button>
            </div>
          </CardContent>
        </Card>
      )}
    </PaginaConsultas>
  );
}
