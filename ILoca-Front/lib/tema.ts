"use client";

import { useSyncExternalStore } from "react";
import { CHAVE_TEMA as CHAVE } from "@/lib/tema-script";


const ouvintes = new Set<() => void>();
const assinar = (ouvinte: () => void) => {
  ouvintes.add(ouvinte);
  return () => {
    ouvintes.delete(ouvinte);
  };
};
const estaEscuro = () => document.documentElement.classList.contains("dark");

export function alternarTema() {
  const escuro = !estaEscuro();
  document.documentElement.classList.toggle("dark", escuro);
  try {
    localStorage.setItem(CHAVE, escuro ? "escuro" : "claro");
  } catch {
    /* sem armazenamento (janela anônima): vale só até recarregar */
  }
  ouvintes.forEach((ouvinte) => ouvinte());
}

export function useTemaEscuro() {
  // no servidor o padrão é escuro (o claro só depois de o usuário trocar)
  return useSyncExternalStore(assinar, estaEscuro, () => true);
}
