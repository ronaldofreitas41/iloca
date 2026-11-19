import type { Metadata } from "next";
import { Landing } from "@/components/landing/landing";

export const metadata: Metadata = {
  title: "iloca · Sistema de gestão para locadoras",
  description: "Contratos, frota, cobrança, financeiro e manutenção da sua locadora numa tela só, do contrato à devolução.",
};

export default function Page() {
  return <Landing />;
}
