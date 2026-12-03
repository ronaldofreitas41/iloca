import { BadgeDollarSign, Bookmark, Compass, Flag, Gauge, Globe, IdCard, Link2, Radar, ReceiptText, Route, Scale, ShieldAlert, Star, Tags, TrafficCone, FileSearch, type LucideIcon } from "lucide-react";
import { CONSULTAS_PADRAO, type Atalho } from "@/lib/consultas";

/** Um ícone para cada atalho padrão, na mesma ordem de CONSULTAS_PADRAO.atalhos. */
const PADRAO: LucideIcon[] = [Route, TrafficCone, ShieldAlert, ReceiptText, BadgeDollarSign, IdCard, Scale, Gauge, FileSearch];
/** Para as consultas criadas pela empresa. */
const EXTRAS: LucideIcon[] = [Globe, Link2, Bookmark, Compass, Star, Flag, Tags, Radar];

/** Ícone de cada atalho, sem repetir (só volta a repetir se a empresa criar mais que os reservas). */
export function iconesDosAtalhos(atalhos: Atalho[]): LucideIcon[] {
  const usados = new Set<LucideIcon>();
  let extra = 0;
  return atalhos.map((atalho) => {
    // reconhece pelo endereço ou, se a empresa trocou o endereço, pelo nome
    const indice = CONSULTAS_PADRAO.atalhos.findIndex((p) => p.url === atalho.url || p.nome === atalho.nome);
    let icone = PADRAO[indice];
    if (!icone || usados.has(icone)) icone = EXTRAS[extra++ % EXTRAS.length];
    usados.add(icone);
    return icone;
  });
}
