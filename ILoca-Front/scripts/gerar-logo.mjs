// Gera os arquivos da marca (SVG + PNG com fundo transparente) em public/brand/.
// As formas vêm de components/brand/logo.tsx (a fonte da verdade da marca).
// Uso: node scripts/gerar-logo.mjs   (usa Edge/Chrome headless; CHROME_BIN para escolher outro)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

const saida = path.resolve(import.meta.dirname, "../public/brand");
fs.mkdirSync(saida, { recursive: true });

const LARANJA = "#f2531b";
const AZUL = "#0f1b2d";

/** Logotipo: palavra "iloca" geométrica com o pingo do "i" laranja (o quadradinho). */
const logo = (cor, largura = 1180, altura = 460) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -3 118 46" width="${largura}" height="${altura}" fill="none" role="img" aria-label="iloca">
  <g stroke="${cor}" stroke-width="6.4" stroke-linecap="round">
    <path d="M6 17v17"/>
    <path d="M21 5v29"/>
    <circle cx="41" cy="25.5" r="8.6"/>
    <path d="M73.4 19.2a8.6 8.6 0 1 0 0 12.6"/>
    <circle cx="93" cy="25.5" r="8.6"/>
    <path d="M101.6 16v18"/>
  </g>
  <rect x="2.6" y="2" width="7" height="7" rx="1.8" transform="rotate(-14 6 5.5)" fill="${LARANJA}"/>
</svg>
`;

/** Ícone: o "dado" laranja da marca. `furo` é a cor do furo (a do fundo onde o ícone será usado). */
const icone = (furo) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="1024" height="1024" role="img" aria-label="iloca">
  <rect x="10" y="10" width="80" height="80" rx="20" fill="${LARANJA}"/>
  <circle cx="42" cy="36" r="9" fill="${furo}"/>
</svg>
`;

const arquivos = [
  ["iloca-logo", logo(AZUL)], // para fundos claros
  ["iloca-logo-branca", logo("#ffffff")], // para fundos escuros
  ["iloca-icone", icone(AZUL)],
  // versão leve (~480 px) embutida nos PDFs: sai também como lib/pdf/marca-dados.ts
  ["iloca-logo-pdf", logo(AZUL, 480, 187)],
];
for (const [nome, svg] of arquivos) fs.writeFileSync(path.join(saida, `${nome}.svg`), svg);

const candidatos = [
  process.env.CHROME_BIN,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].filter(Boolean);
const navegador = candidatos.find((c) => fs.existsSync(c));
if (!navegador) throw new Error("Nenhum Edge/Chrome encontrado. Defina CHROME_BIN.");

const perfil = fs.mkdtempSync(path.join(os.tmpdir(), "logo-"));
for (const [nome, svg] of arquivos) {
  const w = svg.match(/width="(\d+)"/)[1];
  const h = svg.match(/height="(\d+)"/)[1];
  const png = path.join(saida, `${nome}.png`);
  try {
    execFileSync(navegador, [
      "--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run",
      "--default-background-color=00000000", // fundo transparente
      `--user-data-dir=${perfil}`, `--window-size=${w},${h}`, `--screenshot=${png}`,
      "file:///" + path.join(saida, `${nome}.svg`).replace(/\\/g, "/"),
    ], { stdio: "ignore", timeout: 60000 });
  } catch { /* o Edge às vezes sai com código != 0 mesmo após gravar o arquivo */ }
  if (!fs.existsSync(png)) { console.log("FALHA", nome); continue; }
  const b = fs.readFileSync(png);
  const rgba = b[25] === 6; // tipo de cor 6 = RGBA (tem canal alfa)
  console.log(`ok   ${nome}.png  ${b.readUInt32BE(16)}x${b.readUInt32BE(20)}  ${rgba ? "fundo transparente" : "SEM transparência"}`);
}
fs.rmSync(perfil, { recursive: true, force: true });

// Dados do logotipo para os PDFs (jsPDF recebe a imagem como data URL).
const pngPdf = fs.readFileSync(path.join(saida, "iloca-logo-pdf.png"));
fs.writeFileSync(
  path.resolve(import.meta.dirname, "../lib/pdf/marca-dados.ts"),
  `// GERADO por scripts/gerar-logo.mjs — não edite à mão.
/** Logotipo "iloca" (texto azul-marinho + quadradinho laranja), PNG com fundo transparente. */
export const LOGO_PDF = "data:image/png;base64,${pngPdf.toString("base64")}";
/** largura / altura do logotipo. */
export const LOGO_PDF_PROPORCAO = 480 / 187;
`,
);
console.log("ok   lib/pdf/marca-dados.ts");
