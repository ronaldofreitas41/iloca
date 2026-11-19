import type { CSSProperties } from "react";

/** Logotipo "iloca": palavra geométrica com o pingo do "i" laranja inclinado. */
export function Logo({
  className = "h-8",
  color = "currentColor",
  title = "iloca",
}: {
  className?: string;
  color?: string;
  title?: string;
}) {
  return (
    <svg viewBox="0 0 110 40" role="img" aria-label={title} className={className} fill="none">
      <g stroke={color} strokeWidth="6.4" strokeLinecap="round">
        <path d="M6 17v17" />
        <path d="M21 5v29" />
        <circle cx="41" cy="25.5" r="8.6" />
        <path d="M73.4 19.2a8.6 8.6 0 1 0 0 12.6" />
        <circle cx="93" cy="25.5" r="8.6" />
        <path d="M101.6 16v18" />
      </g>
      <rect x="2.6" y="2" width="7" height="7" rx="1.8" transform="rotate(-14 6 5.5)" fill="#f2531b" />
    </svg>
  );
}

/** O "dado" laranja da marca (ícone). */
export function Dado({
  className = "h-16 w-16",
  hole = "#0f1b2d",
  style,
}: {
  className?: string;
  hole?: string;
  style?: CSSProperties;
}) {
  return (
    <svg viewBox="0 0 100 100" className={className} style={style} aria-hidden="true">
      <rect x="10" y="10" width="80" height="80" rx="20" fill="#f2531b" />
      <circle cx="42" cy="36" r="9" fill={hole} />
    </svg>
  );
}
