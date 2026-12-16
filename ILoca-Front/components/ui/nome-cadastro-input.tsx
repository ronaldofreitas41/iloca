"use client";

import { useEffect, useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { tipoDoCadastro } from "@/lib/cadastro-parceiro";
import type { FonteCadastro, NomeCadastroInputProps } from "@/lib/types";

// Divide só a busca em andamento entre os campos da mesma tela; cada tela que abre busca de novo,
// para um cadastro recém-feito (ex.: cliente novo) já aparecer sem recarregar a página.
const cache: Partial<Record<FonteCadastro, Promise<string[]>>> = {};
const buscadoEm: Partial<Record<FonteCadastro, number>> = {};
const VALIDADE_MS = 3000;

function carregarNomes(fonte: FonteCadastro): Promise<string[]> {
  if (cache[fonte] && Date.now() - (buscadoEm[fonte] ?? 0) < VALIDADE_MS) return cache[fonte]!;
  buscadoEm[fonte] = Date.now();
  // Fornecedores e parceiros vêm da mesma rota, filtrados pelo tipo.
  const tipo = fonte === "parceiros" ? "parceiro" : fonte === "fornecedores" ? "fornecedor" : null;
  cache[fonte] = fetch(`/api/${tipo ? "parceiros" : fonte}`, { credentials: "include" })
    .then((r) => (r.ok ? r.json() : []))
    .then((d) => {
      const lista: Array<{ nome?: string | null; tipo_cadastro?: string | null }> = Array.isArray(d) ? d : d?.data ?? [];
      return lista.filter((x) => !tipo || tipoDoCadastro(x) === tipo).map((x) => x.nome?.trim() ?? "").filter(Boolean);
    })
    .catch(() => {
      delete cache[fonte];
      return [] as string[];
    });
  return cache[fonte]!;
}

/** Nomes dos cadastros informados (sem repetição, ordenados). */
export function useNomesCadastro(fontes: FonteCadastro[]) {
  const [nomes, setNomes] = useState<string[]>([]);
  const chave = fontes.join(",");
  useEffect(() => {
    let ativo = true;
    Promise.all(fontes.map(carregarNomes)).then((listas) => {
      if (ativo) setNomes([...new Set(listas.flat())].sort((a, b) => a.localeCompare(b)));
    });
    return () => {
      ativo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave]);
  return nomes;
}

/** Confere (sem diferenciar maiúsculas) se o nome existe no cadastro. Lista vazia = não bloqueia. */
export function nomeNoCadastro(nomes: string[], valor?: string | null) {
  const v = (valor ?? "").trim().toLowerCase();
  return !v || nomes.length === 0 || nomes.some((n) => n.toLowerCase() === v);
}

/** Campo de nome com busca no cadastro (evita nome que "não bate") e aviso quando não existe. */
export function NomeCadastroInput({ value, onChange, fontes, id, placeholder, className, aviso }: NomeCadastroInputProps) {
  const nomes = useNomesCadastro(fontes);
  const lista = useId();
  const fora = !nomeNoCadastro(nomes, value);
  return (
    <>
      <Input
        id={id}
        list={lista}
        value={value}
        placeholder={placeholder ?? "Digite para buscar no cadastro"}
        className={className}
        onChange={(e) => onChange(e.target.value)}
      />
      <datalist id={lista}>
        {nomes.map((nome) => (
          <option key={nome} value={nome} />
        ))}
      </datalist>
      {fora && (
        <p className="text-xs text-amber-600">{aviso ?? "Nome não encontrado no cadastro. Escolha um da lista para evitar divergência."}</p>
      )}
    </>
  );
}
