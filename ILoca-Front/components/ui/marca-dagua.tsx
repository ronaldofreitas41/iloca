"use client";

import { usePathname } from "next/navigation";

/**
 * Marca d'água da tela: o logotipo "iloca" repetido na diagonal, bem clarinho, atrás de tudo o que o usuário lê.
 * Só aparece nas telas do sistema (não na apresentação nem no login) e nunca captura cliques.
 */

const TELHA = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="230" viewBox="0 0 360 230">
  <g transform="rotate(-18 180 115) translate(95 85) scale(1.45)" opacity="0.055" fill="none">
    <g stroke="#0f1b2d" stroke-width="6.4" stroke-linecap="round">
      <path d="M6 17v17"/><path d="M21 5v29"/><circle cx="41" cy="25.5" r="8.6"/>
      <path d="M73.4 19.2a8.6 8.6 0 1 0 0 12.6"/><circle cx="93" cy="25.5" r="8.6"/><path d="M101.6 16v18"/>
    </g>
    <rect x="2.6" y="2" width="7" height="7" rx="1.8" transform="rotate(-14 6 5.5)" fill="#f2531b"/>
  </g>
</svg>`;

const FUNDO = `url("data:image/svg+xml,${encodeURIComponent(TELHA)}")`;
const PUBLICAS = ["/", "/login"];

export function MarcaDagua() {
  const pathname = usePathname();
  if (PUBLICAS.includes(pathname)) return null;
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-39 select-none print:block"
      style={{ backgroundImage: FUNDO, backgroundRepeat: "repeat", backgroundSize: "360px 230px" }}
    />
  );
}
