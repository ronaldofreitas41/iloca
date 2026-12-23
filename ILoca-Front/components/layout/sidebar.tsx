"use client";

import { ehExterno, useConsultas } from "@/lib/consultas";
import { iconesDosAtalhos } from "@/lib/consultas-icones";
import { useEffect, useState, type ComponentType } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  LogOut,
  LayoutGrid,
  Moon,
  Sun,
  User,
  X,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { alternarTema, useTemaEscuro } from "@/lib/tema";
import { Dado, Logo } from "@/components/brand/logo";
import { normalizarPermissoes } from "@/lib/utils";
import { navGroups } from "@/lib/common";
import { planoTemFuncao, telaForaDoPlano } from "@/lib/planos";
import { usuarioLogado } from "@/lib/permissoes-client";
import { ehSuperAdmin, EVENTO_USUARIO } from "@/lib/sessao";
import type { NavItemSidebar, UsuarioSidebar, SidebarProps, NavGroup } from "@/lib/types";

/** Telas cujo back-end ainda não foi portado (aparecem de volta quando o serviço existir). */
// (pelo endereço: "Contas bancárias" usa a mesma permissão "fluxo", mas já funciona)
const TELAS_INDISPONIVEIS = new Set(["/fluxo"]);

/**
 * Visibilidade dos itens do menu (o servidor continua sendo quem autoriza):
 * - SUPER_ADMIN só administra empresas e os planos delas (os clientes do sistema; os demais veem as empresas do próprio grupo);
 * - ADMIN vê tudo da própria empresa, mais Usuários e Auditoria;
 * - demais perfis veem somente os módulos que receberam.
 */
function usuarioPodeAcessar(item: NavItemSidebar, usuario: UsuarioSidebar | null) {
  if (!usuario) return false;
  const perfil = String(usuario.perfil ?? "").toUpperCase();

  if (TELAS_INDISPONIVEIS.has(item.href)) return false;
  if (perfil === "SUPER_ADMIN") return item.resource === "empresas" || item.href === "/planos";
  if (item.href === "/planos") return false;
  if (telaForaDoPlano(item.href, usuario.bloqueios)) return false; // vale também para o ADMIN
  if (item.somenteAdmin || item.resource === "usuarios") return perfil === "ADMIN";
  if (!item.resource) return true;
  if (perfil === "ADMIN") return true;

  return normalizarPermissoes(usuario.permissoes)[item.resource] === true;
}

/** SUPER_ADMIN só administra empresas: não dispara as buscas de alertas de negócio (pendências, contas). */
function logadoComoSuperAdmin() {
  try {
    const salvo = sessionStorage.getItem("mh3_usuario");
    return salvo ? ehSuperAdmin(JSON.parse(salvo)) : false;
  } catch {
    return false;
  }
}

/** Endereço externo abre em nova aba. */
const novaAba = (href: string) => (ehExterno(href) ? { target: "_blank", rel: "noopener noreferrer" } : {});

export function Sidebar({
  collapsed: collapsedProp,
  onCollapsedChange,
  onClose,
}: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const [collapsedState, setCollapsedState] = useState(false);
  const [usuario, setUsuario] = useState<UsuarioSidebar | null>(null);
  const temaEscuro = useTemaEscuro();
  const [saindo, setSaindo] = useState(false);
  const [pendenciasQtd, setPendenciasQtd] = useState(0);
  const [vencidasQtd, setVencidasQtd] = useState(0);
  const alertaDoItem = (href: string) => (href === "/pendencias" ? pendenciasQtd : href === "/contas-vencidas" ? vencidasQtd : 0);

  const collapsed = collapsedProp ?? collapsedState;

  // Consultas: os atalhos vêm do cadastro editável da empresa.
  const temConsultas = planoTemFuncao(usuario?.bloqueios, "consultas");
  const consultas = useConsultas(Boolean(usuario) && temConsultas && String(usuario?.perfil).toUpperCase() !== "SUPER_ADMIN");
  const iconesConsultas = iconesDosAtalhos(consultas.dados.atalhos);
  // Consultas entra antes do último grupo (Configurações).
  const gruposFixos = navGroups as NavGroup[];
  const grupos: NavGroup[] = [
    ...gruposFixos.slice(0, -1),
    // os atalhos externos não têm tela própria: o grupo inteiro sai quando o plano não inclui Consultas
    ...(temConsultas
      ? [
          {
            label: "Consultas",
            items: [
              ...consultas.dados.atalhos.map((a, i) => ({ label: a.nome, href: a.url, icon: iconesConsultas[i] })),
              { label: "Todas as consultas", href: "/consultas", icon: LayoutGrid },
            ],
          },
        ]
      : []),
    ...gruposFixos.slice(-1),
  ];

  // Guarda quais grupos estão abertos.
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  // Muda a cada gravação na API, para os alertas baixarem sem precisar trocar de tela.
  const [versaoAlertas, setVersaoAlertas] = useState(0);
  useEffect(() => {
    let espera: ReturnType<typeof setTimeout>;
    // a espera junta as várias gravações de uma exclusão em lote numa só leitura
    const reler = () => {
      clearTimeout(espera);
      espera = setTimeout(() => setVersaoAlertas((v) => v + 1), 500);
    };
    window.addEventListener("mh3:dados-alterados", reler);
    return () => {
      clearTimeout(espera);
      window.removeEventListener("mh3:dados-alterados", reler);
    };
  }, []);

  // Alerta de pendências: soma tudo o que o usuário pode ver (ajudas, documentos, seguros, pneus, contas).
  useEffect(() => {
    if (logadoComoSuperAdmin()) return;
    let ativo = true;
    fetch("/api/pendencias", { credentials: "include", semBarra: true })
      .then((resposta) => (resposta.ok ? resposta.json() : null))
      .then((dados) => {
        if (!ativo || !dados) return;
        const total = ["ajudas", "documentos", "seguros", "pneus", "romaneios", "revisoes", "manuais", "contratos", "medicoesAGerar", "os"].reduce(
          (soma, chave) => soma + (Array.isArray(dados[chave]) ? dados[chave].length : 0),
          0,
        );
        setPendenciasQtd(total);
      })
      .catch(() => undefined);
    return () => {
      ativo = false;
    };
  }, [pathname, versaoAlertas]);

  // Alerta de contas vencidas ou a vencer em 10 dias (a pagar e a receber).
  useEffect(() => {
    if (logadoComoSuperAdmin() || !planoTemFuncao(usuarioLogado()?.bloqueios, "contas_vencer")) return;
    let ativo = true;
    fetch("/api/contas-vencidas", { credentials: "include", semBarra: true })
      .then((resposta) => (resposta.ok ? resposta.json() : null))
      .then((dados) => {
        if (!ativo || !dados) return;
        setVencidasQtd((Array.isArray(dados.pagar) ? dados.pagar.length : 0) + (Array.isArray(dados.receber) ? dados.receber.length : 0));
      })
      .catch(() => undefined);
    return () => {
      ativo = false;
    };
  }, [pathname, versaoAlertas]);

  useEffect(() => {
    try {
      const usuarioSalvo = sessionStorage.getItem("mh3_usuario");

      if (usuarioSalvo) {
        setUsuario(JSON.parse(usuarioSalvo));
      }

      const sidebarSalva = localStorage.getItem("mh3_sidebar_collapsed");

      if (sidebarSalva === "true") {
        setCollapsedState(true);
      }

      const gruposSalvos = localStorage.getItem("mh3_sidebar_groups");

      if (gruposSalvos) {
        setOpenGroups(JSON.parse(gruposSalvos));
      }
    } catch (error) {
      console.error("Erro ao carregar preferências da sidebar:", error);
    }
  }, []);

  // Dados do usuário logado alterados em outra parte da tela: relê para o menu não ficar desatualizado.
  useEffect(() => {
    function reler() {
      try {
        const salvo = sessionStorage.getItem("mh3_usuario");
        if (salvo) setUsuario(JSON.parse(salvo));
      } catch (error) {
        console.error("Erro ao atualizar o usuário da sidebar:", error);
      }
    }
    window.addEventListener(EVENTO_USUARIO, reler);
    return () => window.removeEventListener(EVENTO_USUARIO, reler);
  }, []);

  useEffect(() => {
    if (pathname !== "/dashboard" || !usuario) return;

    const itensNavegacao = navGroups.flatMap((grupo) => grupo.items);
    const dashboard = itensNavegacao.find((item) => item.href === "/dashboard");
    if (!dashboard || usuarioPodeAcessar(dashboard, usuario)) return;

    const primeiraPaginaPermitida = itensNavegacao.find((item) =>
      usuarioPodeAcessar(item, usuario),
    );
    if (primeiraPaginaPermitida) {
      router.replace(primeiraPaginaPermitida.href);
      return;
    }

    // Sem nenhuma tela liberada: encerra a sessão antes de ir ao login. Só redirecionar criaria um
    // ciclo sem fim, porque o proxy devolve ao painel quem ainda tem o cookie válido.
    void fetch("/api/auth/logout", { method: "POST", credentials: "include" })
      .catch(() => undefined)
      .finally(() => {
        sessionStorage.removeItem("mh3_token");
        sessionStorage.removeItem("mh3_usuario");
        sessionStorage.removeItem("mh3_expira");
        window.location.assign("/login?sessao=sem-acesso");
      });
  }, [pathname, router, usuario]);

  function toggleSidebar() {
    setCollapsedState((estadoAtual: boolean) => {
      const novoEstado = !estadoAtual;

      onCollapsedChange?.(novoEstado);

      try {
        localStorage.setItem("mh3_sidebar_collapsed", String(novoEstado));
      } catch (error) {
        console.error("Erro ao salvar estado da sidebar:", error);
      }

      return novoEstado;
    });
  }

  function toggleGroup(groupLabel: string) {
    setOpenGroups((estadoAtual) => {
      // Se o grupo já está aberto, apenas fecha
      if (estadoAtual[groupLabel]) {
        const novoEstado = {
          ...estadoAtual,
          [groupLabel]: false,
        };

        try {
          localStorage.setItem("mh3_sidebar_groups", JSON.stringify(novoEstado));
        } catch (error) {
          console.error("Erro ao salvar estado dos grupos:", error);
        }

        return novoEstado;
      }

      // Se não está aberto, fecha todos e abre apenas este
      const novoEstado: Record<string, boolean> = {};
      for (const label in estadoAtual) {
        novoEstado[label] = false;
      }
      novoEstado[groupLabel] = true;

      try {
        localStorage.setItem("mh3_sidebar_groups", JSON.stringify(novoEstado));
      } catch (error) {
        console.error("Erro ao salvar estado dos grupos:", error);
      }

      return novoEstado;
    });
  }

  function isGroupActive(group: NavGroup) {
    return group.items.some((item) => {
      if (item.href === "/") {
        return pathname === "/";
      }

      return pathname === item.href || pathname.startsWith(`${item.href}/`);
    });
  }

  function temAcesso(item: NavItemSidebar) {
    return usuarioPodeAcessar(item, usuario);
  }

  async function handleLogout() {
    if (saindo) return;

    try {
      setSaindo(true);

      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });
    } catch (error) {
      console.error("Erro ao realizar logout:", error);
    } finally {
      sessionStorage.removeItem("mh3_token");
      sessionStorage.removeItem("mh3_usuario");
      sessionStorage.removeItem("mh3_expira");

      router.replace("/login");
      router.refresh();
    }
  }

  const nomeUsuario = usuario?.nome || usuario?.login || "Usuário";
  const perfilUsuario = usuario?.perfil || "Usuário";

  const iniciais = nomeUsuario
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0])
    .join("")
    .toUpperCase();

  return (
    <aside
      className={`flex h-full flex-col border-r border-border bg-card transition-[width] duration-300 ${
        collapsed ? "w-18" : "w-65"
      }`}
    >
      {/* Cabeçalho */}
      <div
        className={cn(
          "flex h-16 shrink-0 items-center border-b border-border px-3",
          collapsed ? "justify-center" : "justify-between",
        )}
      >
        {!collapsed ? (
          <Link href="/dashboard" aria-label="iloca" className="flex min-w-0 items-center">
            <Logo className="h-7" color="var(--foreground)" />
          </Link>
        ) : (
          <Dado className="h-9 w-9" />
        )}

        <div className="flex items-center gap-1">
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar menu"
              className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground md:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          )}

          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={
              collapsed ? "Maximizar barra lateral" : "Minimizar barra lateral"
            }
            title={
              collapsed ? "Maximizar barra lateral" : "Minimizar barra lateral"
            }
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
              collapsed && "absolute left-13",
            )}
          >
            {collapsed ? (
              <ChevronRight className="h-5 w-5" />
            ) : (
              <ChevronLeft className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* Navegação */}
      <nav className="flex-1 overflow-y-auto overflow-x-hidden py-4">
        {grupos.map((group) => {
          const grupo = {
            ...group,
            items: group.items.filter(temAcesso),
          };

          if (grupo.items.length === 0) return null;

          const grupoAtivo = isGroupActive(grupo);

          // Quando não houver preferência salva, grupos ativos ficam abertos.
          const isOpen = grupo.solo || (openGroups[grupo.label] ?? grupoAtivo);

          return (
            <div key={grupo.label} className="mb-4">
              {!collapsed ? (
                <>
                  {/* Cabeçalho clicável do grupo (itens avulsos aparecem direto na barra) */}
                  {!grupo.solo && (
                  <button
                    type="button"
                    onClick={() => toggleGroup(grupo.label)}
                    className={cn(
                      "mb-1 flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-wider transition-colors",
                      grupoAtivo
                        ? "text-primary"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    <span>{grupo.label}</span>

                    <ChevronDown
                      className={cn(
                        "h-3.5 w-3.5 transition-transform duration-200",
                        !isOpen && "-rotate-90",
                      )}
                    />
                  </button>
                  )}

                  {/* Opções do grupo */}
                  <div
                    className={cn(
                      "grid transition-[grid-template-rows,opacity] duration-200",
                      isOpen
                        ? "grid-rows-[1fr] opacity-100"
                        : "grid-rows-[0fr] opacity-0",
                    )}
                  >
                    <div className="min-h-0 overflow-hidden">
                      <ul className="space-y-1 px-2">
                        {grupo.items.map((item) => {
                          const Icon = item.icon;

                          const isActive =
                            item.href === "/"
                              ? pathname === "/"
                              : pathname === item.href ||
                                pathname.startsWith(`${item.href}/`);

                          return (
                            <li key={`${item.href}-${item.label}`}>
                              <Link
                                href={item.href}
                                {...novaAba(item.href)}
                                onClick={onClose}
                                className={cn(
                                  "flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
                                  isActive
                                    ? "bg-primary/10 text-primary"
                                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                                )}
                              >
                                <Icon className="h-4.5 w-4.5 shrink-0" />

                                <span className="truncate">{item.label}</span>
                                {alertaDoItem(item.href) > 0 && (
                                  <span className="ml-auto rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold text-white">
                                    {alertaDoItem(item.href)}
                                  </span>
                                )}
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </div>
                </>
              ) : (
                /* Sidebar minimizada: mostra somente os ícones */
                <ul className="space-y-1 px-2">
                  {grupo.items.map((item) => {
                    const Icon = item.icon;

                    const isActive =
                      item.href === "/"
                        ? pathname === "/"
                        : pathname === item.href ||
                          pathname.startsWith(`${item.href}/`);

                    return (
                      <li key={`${item.href}-${item.label}`}>
                        <Link
                          href={item.href}
                          {...novaAba(item.href)}
                          onClick={onClose}
                          title={item.label}
                          aria-label={item.label}
                          className={cn(
                            "group relative flex min-h-10 items-center justify-center rounded-lg transition-colors",
                            isActive
                              ? "bg-primary/10 text-primary"
                              : "text-muted-foreground hover:bg-muted hover:text-foreground",
                          )}
                        >
                          <Icon className="h-4.5 w-4.5" />
                          {alertaDoItem(item.href) > 0 && (
                            <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-brand" />
                          )}

                          <span className="pointer-events-none absolute left-15.5 z-50 hidden whitespace-nowrap rounded-md border border-border bg-card px-3 py-2 text-xs font-medium text-foreground shadow-lg group-hover:block">
                            {item.label}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </nav>

      {/* Usuário e logout */}
      <div className="shrink-0 border-t border-border p-2">
        {!collapsed ? (
          <div className="mb-2 flex items-center gap-2 rounded-lg px-2 py-2">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
              {iniciais || <User className="h-4 w-4" />}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-foreground">
                {nomeUsuario}
              </p>

              <p className="truncate text-[10px] text-muted-foreground">
                {perfilUsuario}
              </p>
            </div>
          </div>
        ) : (
          <div className="mb-2 flex justify-center">
            <div
              title={nomeUsuario}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground"
            >
              {iniciais || <User className="h-4 w-4" />}
            </div>
          </div>
        )}

        <div className={cn("flex gap-1", collapsed ? "flex-col" : "items-center")}>
        <button
          type="button"
          onClick={handleLogout}
          disabled={saindo}
          title={collapsed ? "Sair" : undefined}
          aria-label="Sair"
          className={cn(
            "flex min-h-10 min-w-0 flex-1 items-center rounded-lg text-sm text-red-600 transition-colors hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-60",
            collapsed ? "justify-center px-0" : "gap-3 px-3",
          )}
        >
          <LogOut className="h-4.5 w-4.5 shrink-0" />

          {!collapsed && <span>{saindo ? "Saindo..." : "Sair"}</span>}
        </button>

        <button
          type="button"
          onClick={alternarTema}
          aria-label={temaEscuro ? "Mudar para o tema claro" : "Mudar para o tema escuro"}
          title={temaEscuro ? "Tema escuro (clique para o claro)" : "Tema claro (clique para o escuro)"}
          className={cn(
            "flex h-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
            collapsed ? "w-full" : "w-10 border border-border",
          )}
        >
          {temaEscuro ? <Moon className="h-4.5 w-4.5" /> : <Sun className="h-4.5 w-4.5" />}
        </button>
        </div>
      </div>
    </aside>
  );
}
