// Converte docs/diagramas/*.svg em PNG (2x) usando o Microsoft Edge/Chrome em modo headless.
// Uso: node tools/diagramas.mjs && node tools/diagramas-png.mjs   (CHROME_BIN para escolher outro navegador)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

const dir = path.resolve(import.meta.dirname, "../docs/diagramas");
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

const perfil = fs.mkdtempSync(path.join(os.tmpdir(), "diagramas-"));
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".svg"))) {
  const svg = fs.readFileSync(path.join(dir, f), "utf8");
  const w = svg.match(/<svg[^>]*\swidth="(\d+)"/)[1];
  const h = svg.match(/<svg[^>]*\sheight="(\d+)"/)[1];
  const png = path.join(dir, f.replace(/\.svg$/, ".png"));
  try {
    execFileSync(navegador, [
      "--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run",
      `--user-data-dir=${perfil}`, "--force-device-scale-factor=2",
      `--window-size=${w},${h}`, `--screenshot=${png}`, "file:///" + path.join(dir, f).replace(/\\/g, "/"),
    ], { stdio: "ignore", timeout: 60000 });
  } catch { /* o Edge às vezes sai com código != 0 mesmo após gravar o arquivo */ }
  console.log(fs.existsSync(png) ? "ok   " : "FALHA", f);
}
fs.rmSync(perfil, { recursive: true, force: true });
