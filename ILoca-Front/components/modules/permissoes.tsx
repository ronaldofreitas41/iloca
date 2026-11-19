"use client";

import { useEffect, useState } from "react";
import { Save, ShieldCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { PermissoesMatriz } from "@/components/ui/permissoes-matriz";
import { chamarApi, mensagemErro } from "@/lib/api-client";

type UsuarioItem = { id: number; nome: string; login: string; perfil: string; permissoes: string[] };

async function lista<T>(url: string): Promise<T[]> {
  const resposta = await fetch(url, { credentials: "include" });
  const dados = await resposta.json();
  if (!resposta.ok) throw new Error(dados?.error || "Não foi possível carregar os dados.");
  return Array.isArray(dados) ? dados : dados.data ?? [];
}

/** Permissões por usuário no modelo do back-end (acessar / criar-editar / excluir por módulo). */
export function Permissoes() {
  const [usuarios, setUsuarios] = useState<UsuarioItem[]>([]);
  const [catalogo, setCatalogo] = useState<string[]>([]);
  const [usuarioId, setUsuarioId] = useState("");
  const [permissoes, setPermissoes] = useState<string[]>([]);
  const [salvando, setSalvando] = useState(false);

  async function carregar() {
    try {
      const [u, c] = await Promise.all([lista<UsuarioItem>("/api/usuarios"), lista<string>("/api/perfis/catalogo")]);
      setUsuarios(u);
      setCatalogo(c);
      setUsuarioId((atual) => atual || (u.find((x) => x.perfil.toUpperCase() !== "ADMIN")?.id.toString() ?? ""));
    } catch (erro) {
      alert(mensagemErro(erro));
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  const selecionado = usuarios.find((u) => String(u.id) === usuarioId);
  const administrador = selecionado?.perfil.toUpperCase() === "ADMIN";

  useEffect(() => {
    setPermissoes(selecionado?.permissoes ?? []);
  }, [selecionado]);

  async function salvar() {
    if (!selecionado || administrador || salvando) return;
    setSalvando(true);
    try {
      await chamarApi(`/api/usuarios/${selecionado.id}`, "PUT", { permissoes });
      await carregar();
      alert("Permissões salvas. Valem no próximo login do usuário.");
    } catch (erro) {
      alert(mensagemErro(erro));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="min-h-screen bg-background p-4 text-foreground sm:p-6 lg:p-9">
      <div className="mx-auto w-full max-w-5xl space-y-6">
        <div>
          <p className="mb-1 text-sm font-medium text-primary">Configurações</p>
          <h1 className="text-3xl font-bold tracking-tight">Permissões de usuários</h1>
          <p className="mt-2 text-sm text-muted-foreground">Defina os módulos e ações disponíveis para cada usuário da empresa.</p>
        </div>
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-primary" />Usuário</CardTitle></CardHeader>
          <CardContent>
            <Label htmlFor="usuario">Selecionar usuário</Label>
            <Select value={usuarioId} onValueChange={(v) => setUsuarioId(v ?? "")}>
              <SelectTrigger id="usuario" className="mt-2"><SelectValue placeholder="Selecione um usuário" /></SelectTrigger>
              <SelectContent>{usuarios.map((u) => <SelectItem key={u.id} value={String(u.id)}>{u.nome} ({u.login}) — {u.perfil}</SelectItem>)}</SelectContent>
            </Select>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Permissões de acesso</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {administrador && <p className="rounded-lg border border-border bg-muted/40 p-3 text-sm text-muted-foreground">Administradores têm acesso a todos os módulos da empresa; as permissões deles não são editáveis.</p>}
            <PermissoesMatriz catalogo={catalogo} valor={permissoes} onChange={setPermissoes} desabilitado={administrador} />
            <div className="flex justify-end">
              <Button onClick={salvar} disabled={!selecionado || administrador || salvando}><Save className="mr-2 h-4 w-4" />{salvando ? "Salvando..." : "Salvar permissões"}</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
