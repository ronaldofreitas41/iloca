"use client";

import { useCallback, useEffect, useState } from "react";
import { normalizarPermissoes } from "@/lib/utils";

/**
 * Módulo Consultas: só atalhos para sites externos e um cadastro de trechos de Free Flow.
 * Nada é consultado automaticamente.
 */
export type Atalho = { nome: string; url: string };
export type Trecho = { rodovia: string; uf: string; trecho: string; concessionaria: string; situacao: string; url: string };
export type Consultas = { atalhos: Atalho[]; trechos: Trecho[]; detran: Record<string, string> };

export const URL_FREE_FLOW_ANTT = "https://www.gov.br/antt/pt-br/free-flow/free-flow";

export const UFS = ["AC", "AL", "AM", "AP", "BA", "CE", "DF", "ES", "GO", "MA", "MG", "MS", "MT", "PA", "PB", "PE", "PI", "PR", "RJ", "RN", "RO", "RR", "RS", "SC", "SE", "SP", "TO"];

export const CONSULTAS_PADRAO: Consultas = {
  atalhos: [
    { nome: "Pedágios / Free Flow", url: "/consultas-pedagios" },
    { nome: "Multas de trânsito", url: "https://portalservicos.senatran.serpro.gov.br/" },
    { nome: "Multas PRF", url: "https://www.gov.br/pt-br/servicos/consultar-e-pagar-multas-de-transito-da-prf" },
    { nome: "Débitos de veículos", url: "/consultas-debitos" },
    { nome: "Tabela FIPE", url: "https://veiculos.fipe.org.br/" },
    { nome: "ANTT / RNTRC", url: "https://consultapublica.antt.gov.br/Site/ConsultaRNTRC.aspx" },
    { nome: "INMETRO", url: "https://servicos.rbmlq.gov.br/" },
    { nome: "Tacógrafo", url: "https://cronotacografo.rbmlq.gov.br/certificados/consultar" },
    { nome: "Consulta CNPJ", url: "https://solucoes.receita.fazenda.gov.br/Servicos/cnpjreva/cnpjreva_Solicitacao.asp" },
    { nome: "Serasa (consultas financeiras)", url: "https://www.serasaexperian.com.br/" },
  ],
  trechos: [],
  detran: Object.fromEntries(UFS.map((uf) => [uf, `https://www.detran.${uf.toLowerCase()}.gov.br/`])),
};

/** Só aceita site (http/https) ou as telas internas de Consultas: nada de "javascript:" no menu. */
export const urlValida = (url: string) => /^https?:\/\/\S+$/i.test(url) || /^\/consultas-[a-z-]+$/.test(url);
export const ehExterno = (url: string) => /^https?:/i.test(url);

function ler(valor: string | null | undefined): Consultas {
  try {
    const salvo = JSON.parse(valor || "") as Partial<Consultas>;
    return {
      atalhos: Array.isArray(salvo.atalhos) ? salvo.atalhos.filter((a) => a?.nome && urlValida(a.url)) : CONSULTAS_PADRAO.atalhos,
      trechos: Array.isArray(salvo.trechos) ? salvo.trechos : [],
      detran: { ...CONSULTAS_PADRAO.detran, ...(salvo.detran || {}) },
    };
  } catch {
    return CONSULTAS_PADRAO;
  }
}

function podeEditarConsultas() {
  try {
    const usuario = JSON.parse(sessionStorage.getItem("mh3_usuario") || "null");
    if (!usuario) return false;
    return String(usuario.perfil).toUpperCase() === "ADMIN" || normalizarPermissoes(usuario.permissoes)["configuracoes:editar"] === true;
  } catch {
    return false;
  }
}

export function useConsultas(ativo = true) {
  const [dados, setDados] = useState<Consultas>(CONSULTAS_PADRAO);
  const [carregado, setCarregado] = useState(false);
  const [podeEditar, setPodeEditar] = useState(false);

  useEffect(() => {
    if (!ativo) return;
    let vivo = true;
    setPodeEditar(podeEditarConsultas());
    fetch("/api/configuracoes/consultas", { credentials: "include", semBarra: true })
      .then((resposta) => (resposta.ok ? resposta.json() : null))
      .then((corpo) => {
        if (!vivo || !corpo) return;
        setDados(ler(corpo.valor));
        setCarregado(true);
      })
      .catch(() => undefined);
    return () => {
      vivo = false;
    };
  }, [ativo]);

  /** Lança erro com a mensagem do servidor. Sem a leitura prévia não grava, para não apagar o cadastro salvo. */
  const salvar = useCallback(async (novo: Consultas) => {
    if (!carregado) throw new Error("O cadastro ainda não foi carregado. Atualize a página e tente novamente.");
    const resposta = await fetch("/api/configuracoes/consultas", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ valor: JSON.stringify(novo) }),
    });
    if (!resposta.ok) {
      const corpo = await resposta.json().catch(() => null);
      throw new Error(corpo?.error || "Não foi possível salvar.");
    }
    setDados(novo);
  }, [carregado]);

  return { dados, salvar, podeEditar };
}
