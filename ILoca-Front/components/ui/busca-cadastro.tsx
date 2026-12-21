"use client";

import { useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { ChevronDown, Search, X } from "lucide-react";

/** Item da busca: o valor gravado e os textos em que dá para procurar. */
export type OpcaoBusca = {
  valor: string;
  /** código automático do sistema (FRT-000001, IMP-000001) */
  codigo?: string | null;
  placa?: string | null;
  /** descrição, marca, modelo, nº de série... */
  identificacao?: string | null;
  /** título do grupo na lista (ex.: "Veículos", "Implementos") */
  grupo?: string;
};

/** Sem acento, minúsculo; a versão "compacta" também tira espaço e hífen (ABC-1D23 = abc1d23). */
const normalizar = (texto: string) => texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const compactar = (texto: string) => normalizar(texto).replace(/[^a-z0-9]/g, "");

export const rotuloOpcao = (o: OpcaoBusca) => [o.codigo, o.placa, o.identificacao].filter(Boolean).join(" — ");

/**
 * Campo de seleção com busca: digite parte do código, da placa ou da identificação e escolha na lista.
 * Teclado: setas para navegar, Enter para escolher, Esc para fechar.
 */
export function BuscaCadastro({
  opcoes,
  valor,
  onSelecionar,
  placeholder = "Buscar por código, placa ou identificação",
  vazio = "Nada encontrado.",
  disabled,
  id,
}: {
  opcoes: OpcaoBusca[];
  valor: string;
  onSelecionar: (valor: string) => void;
  placeholder?: string;
  vazio?: string;
  disabled?: boolean;
  id?: string;
}) {
  const [aberto, setAberto] = useState(false);
  const [termo, setTermo] = useState("");
  const [ativo, setAtivo] = useState(0);
  const lista = useRef<HTMLUListElement>(null);
  const idLista = useId();
  const selecionada = opcoes.find((o) => o.valor === valor);

  const filtradas = useMemo(() => {
    const termos = normalizar(termo).split(/\s+/).filter(Boolean);
    if (!termos.length) return opcoes;
    return opcoes.filter((o) => {
      const texto = normalizar(rotuloOpcao(o));
      const compacto = compactar(rotuloOpcao(o));
      return termos.every((t) => texto.includes(t) || compacto.includes(compactar(t)));
    });
  }, [opcoes, termo]);

  function escolher(o: OpcaoBusca) {
    onSelecionar(o.valor);
    setAberto(false);
    setTermo("");
  }

  function teclado(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setAberto(true);
      const proximo = Math.max(0, Math.min(filtradas.length - 1, ativo + (event.key === "ArrowDown" ? 1 : -1)));
      setAtivo(proximo);
      lista.current?.children[proximo]?.scrollIntoView({ block: "nearest" });
    } else if (event.key === "Enter") {
      if (aberto && filtradas[ativo]) {
        event.preventDefault();
        escolher(filtradas[ativo]);
      }
    } else if (event.key === "Escape") {
      setAberto(false);
      setTermo("");
    }
  }

  let grupoAnterior: string | undefined;
  return (
    <div className="relative">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={aberto}
          aria-controls={idLista}
          aria-autocomplete="list"
          autoComplete="off"
          disabled={disabled}
          placeholder={selecionada ? rotuloOpcao(selecionada) : placeholder}
          value={aberto ? termo : selecionada ? rotuloOpcao(selecionada) : ""}
          onFocus={() => {
            setAberto(true);
            setAtivo(0);
          }}
          onBlur={() => {
            setAberto(false);
            setTermo("");
          }}
          onChange={(event) => {
            setTermo(event.target.value);
            setAtivo(0);
            setAberto(true);
          }}
          onKeyDown={teclado}
          className="flex h-10 w-full rounded-md border border-input bg-muted/20 py-2 pl-9 pr-16 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
        />
        <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
          {selecionada && !disabled && (
            <button
              type="button"
              aria-label="Limpar seleção"
              className="rounded p-1 text-muted-foreground hover:text-foreground"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onSelecionar("")}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        </div>
      </div>
      {aberto && !disabled && (
        <ul
          id={idLista}
          ref={lista}
          role="listbox"
          className="absolute z-50 mt-1 max-h-72 w-full overflow-y-auto rounded-md border border-border bg-popover p-1 text-sm shadow-lg"
        >
          {filtradas.length === 0 && <li className="px-3 py-2 text-muted-foreground">{vazio}</li>}
          {filtradas.map((o, indice) => {
            const titulo = o.grupo && o.grupo !== grupoAnterior ? o.grupo : null;
            grupoAnterior = o.grupo;
            return (
              <li key={o.valor} role="option" aria-selected={o.valor === valor}>
                {titulo && <div className="px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">{titulo}</div>}
                <button
                  type="button"
                  className={`flex w-full flex-wrap items-baseline gap-x-2 rounded px-3 py-1.5 text-left ${indice === ativo ? "bg-accent" : "hover:bg-accent/60"} ${o.valor === valor ? "font-semibold" : ""}`}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setAtivo(indice)}
                  onClick={() => escolher(o)}
                >
                  {o.codigo && <span className="font-mono text-xs text-primary">{o.codigo}</span>}
                  {o.placa && <span className="font-medium">{o.placa}</span>}
                  {o.identificacao && <span className="text-xs text-muted-foreground">{o.identificacao}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
