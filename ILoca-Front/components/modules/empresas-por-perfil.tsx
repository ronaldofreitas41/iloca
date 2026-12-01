"use client";

import { useEffect, useState } from "react";
import { Empresas } from "@/components/modules/empresas";
import { EmpresasGrupo } from "@/components/modules/empresas-grupo";
import { ehSuperAdmin } from "@/lib/sessao";

/** Mesmo menu, duas telas: o SUPER_ADMIN gerencia os clientes; cada cliente gerencia as empresas do seu grupo. */
export function EmpresasPorPerfil() {
  const [superAdmin, setSuperAdmin] = useState<boolean | null>(null);

  useEffect(() => {
    // a sessão só existe no navegador; numa aba nova ela é restaurada antes de a página recarregar
    try {
      const salvo = sessionStorage.getItem("mh3_usuario");
      if (salvo) setSuperAdmin(ehSuperAdmin(JSON.parse(salvo)));
    } catch {
      setSuperAdmin(false);
    }
  }, []);

  if (superAdmin === null) return null;
  return superAdmin ? <Empresas /> : <EmpresasGrupo />;
}
