"use client";

import { useEffect, useId, useState } from "react";
import { Input } from "@/components/ui/input";

export type FonteCadastro = "clientes" | "parceiros" | "funcionarios";

const cache: Partial<Record<FonteCadastro, Promise<string[]>>> = {};

function carregarNomes(fonte: FonteCadastro): Promise<string[]> {
  cache[fonte] ??= fetch(`/api/${fonte}`, { credentials: "include" })
    .then((r) => (r.ok ? r.json() : []))
    .then((d) => {
      const lista: Array<{ nome?: string | null }> = Array.isArray(d) ? d : d?.data ?? [];
      return lista.map((x) => x.nome?.trim() ?? "").filter(Boolean);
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

type Props = {
  value: string;
  onChange: (valor: string) => void;
  fontes: FonteCadastro[];
  id?: string;
  placeholder?: string;
  className?: string;
  /** Texto do aviso quando o nome digitado não está no cadastro. */
  aviso?: string;
};

/** Campo de nome com busca no cadastro (evita nome que "não bate") e aviso quando não existe. */
export function NomeCadastroInput({ value, onChange, fontes, id, placeholder, className, aviso }: Props) {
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
