// Copia o motor de leitura de código de barras (WebAssembly) para public/, para o
// leitor de boleto carregá-lo do próprio sistema (sem depender de CDN externo).
import { copyFileSync, mkdirSync } from "node:fs";

const origem = new URL("../node_modules/zxing-wasm/dist/reader/zxing_reader.wasm", import.meta.url);
const destino = new URL("../public/zxing/", import.meta.url);
mkdirSync(destino, { recursive: true });
copyFileSync(origem, new URL("zxing_reader.wasm", destino));
