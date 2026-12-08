"use client";

import { FormEvent, Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Eye, EyeOff, Loader2, LockKeyhole, UserRound } from "lucide-react";
import { Dado, Logo } from "@/components/brand/logo";
import { ehSuperAdmin, telaInicial, usuarioDaApi } from "@/lib/sessao";
import type { LoginResponse, UsuarioApi } from "@/lib/types";

/** Painel lateral com o dado laranja animado. */
function PainelMarca() {
  return (
    <aside className="relative hidden overflow-hidden bg-navy text-white lg:flex lg:w-[51%] lg:flex-col lg:justify-between lg:p-12">
      <Link href="/" aria-label="Voltar para o início" className="relative z-10 w-fit">
        <Logo className="h-9" color="#ffffff" />
      </Link>

      {/* Anéis, dado principal e dados soltos */}
      <div className="pointer-events-none absolute left-1/2 top-[38%] h-[34rem] w-[34rem] -translate-x-1/2 -translate-y-1/2" aria-hidden="true">
        <span className="il-ring absolute inset-[22%] rounded-full border border-brand/60" />
        <span className="il-ring absolute inset-[22%] rounded-full border border-brand/40" style={{ animationDelay: "1.5s" }} />
        <span className="il-spin-slow absolute inset-0 rounded-full border border-white/10">
          <span className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-brand shadow-[0_0_18px_4px_rgba(242,83,27,.6)]" />
        </span>
        <span className="il-spin-rev absolute inset-[12%] rounded-full border border-white/15">
          <span className="absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-white/70" />
        </span>
        <span className="absolute inset-[24%] rounded-full border border-white/20" />
        <Dado className="il-wobble absolute inset-[30%] h-[40%] w-[40%] drop-shadow-[0_20px_40px_rgba(242,83,27,.35)]" hole="#0f1b2d" />
      </div>

      <span className="il-drift pointer-events-none absolute bottom-[26%] left-[14%] h-16 w-16 rounded-2xl bg-white/[.07]" style={{ "--r": "-8deg" } as React.CSSProperties} aria-hidden="true">
        <span className="absolute left-[34%] top-[30%] h-3 w-3 rounded-full bg-navy" />
      </span>
      <span className="il-drift pointer-events-none absolute bottom-[18%] right-[-1rem] h-14 w-14 rounded-2xl bg-white/[.06]" style={{ "--r": "20deg", animationDelay: "-4s" } as React.CSSProperties} aria-hidden="true">
        <span className="absolute left-[34%] top-[30%] h-2.5 w-2.5 rounded-full bg-navy" />
      </span>

      <div className="relative z-10 max-w-md">
        <h1 className="text-4xl font-bold leading-[1.1] tracking-tight xl:text-[2.75rem]">Do contrato à devolução, tudo num lugar só.</h1>
        <p className="mt-4 text-base text-white/70">Frota, contratos, estoque e financeiro da sua locadora, com os números do dia na primeira tela.</p>
      </div>
    </aside>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [login, setLogin] = useState("");
  const [senha, setSenha] = useState("");
  const [verSenha, setVerSenha] = useState(false);
  // Vindo de uma sessão vencida (00:00) ou invalidada, avisa em vez de parecer um erro de login.
  const motivo = searchParams.get("sessao");
  const [erro, setErro] = useState(
    motivo === "expirada"
      ? "Sua sessão expirou. Entre novamente para continuar."
      : motivo === "sem-acesso"
        ? "Seu usuário não tem nenhuma tela liberada. Peça acesso ao administrador."
        : "",
  );
  const [carregando, setCarregando] = useState(false);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErro("");

    if (!login.trim() || !senha) {
      setErro("Preencha o login e a senha.");
      return;
    }

    try {
      setCarregando(true);

      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          login: login.trim(),
          senha,
        }),
      });

      const data: LoginResponse = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Usuário ou senha inválidos.");
      }

      if (!data.token) {
        throw new Error("O servidor não retornou o token de autenticação.");
      }

      sessionStorage.setItem("mh3_token", data.token);

      const usuario = data.usuario ? usuarioDaApi(data.usuario) : null;
      if (usuario) {
        sessionStorage.setItem("mh3_usuario", JSON.stringify(usuario));
      }

      const redirect = searchParams.get("redirect");

      // SUPER_ADMIN só administra empresas: não faz sentido mandá-lo para telas de negócio.
      // Os demais voltam para a tela pedida ou abrem na tela inicial do perfil (OPERACIONAL: Gestão à vista).
      const destino =
        usuario && ehSuperAdmin(usuario)
          ? telaInicial(usuario)
          : redirect && redirect.startsWith("/") && !redirect.startsWith("//")
            ? redirect
            : usuario
              ? telaInicial(usuario)
              : "/dashboard";

      router.replace(destino);
      router.refresh();
    } catch (error) {
      console.error("Erro ao realizar login:", error);

      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível realizar o login.",
      );
    } finally {
      setCarregando(false);
    }
  }

  const campo =
    "h-12 w-full rounded-lg border border-input bg-white pl-10 pr-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-brand focus:ring-4 focus:ring-brand/15 disabled:cursor-not-allowed disabled:opacity-60";

  return (
    <main className="flex min-h-screen bg-background">
      <PainelMarca />

      <section className="flex flex-1 items-center justify-center px-6 py-10">
        <div className="il-fade-up w-full max-w-sm">
          <Link href="/" aria-label="Voltar para o início" className="mb-10 block w-fit lg:hidden">
            <Logo className="h-8" color="var(--foreground)" />
          </Link>

          <h2 className="text-3xl font-bold tracking-tight text-foreground">Bem-vindo de volta</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">Entre com o usuário fornecido pela sua locadora.</p>

          <form onSubmit={handleLogin} className="mt-8 space-y-5">
            <div className="space-y-2">
              <label htmlFor="login" className="text-sm font-semibold text-foreground">Usuário</label>
              <div className="relative">
                <UserRound size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="login"
                  name="login"
                  type="text"
                  value={login}
                  onChange={(event) => {
                    setLogin(event.target.value);
                    if (erro) setErro("");
                  }}
                  placeholder="Usuário"
                  autoComplete="username"
                  autoFocus
                  disabled={carregando}
                  className={campo}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="senha" className="text-sm font-semibold text-foreground">Senha</label>
              <div className="relative">
                <LockKeyhole size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="senha"
                  name="senha"
                  type={verSenha ? "text" : "password"}
                  value={senha}
                  onChange={(event) => {
                    setSenha(event.target.value);
                    if (erro) setErro("");
                  }}
                  placeholder="Digite sua senha"
                  autoComplete="current-password"
                  disabled={carregando}
                  className={`${campo} pr-11`}
                />
                <button
                  type="button"
                  onClick={() => setVerSenha((v) => !v)}
                  aria-label={verSenha ? "Ocultar senha" : "Mostrar senha"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition hover:text-foreground"
                >
                  {verSenha ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {erro && (
              <div role="alert" className="il-pop rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
                {erro}
              </div>
            )}

            <button
              type="submit"
              disabled={carregando}
              className="group flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground shadow-lg shadow-brand/20 transition hover:-translate-y-0.5 hover:bg-primary/95 focus:outline-none focus:ring-4 focus:ring-brand/25 active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
            >
              {carregando ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Entrando...
                </>
              ) : (
                <>
                  Entrar
                  <ArrowRight size={18} className="transition group-hover:translate-x-1" />
                </>
              )}
            </button>
          </form>

          <p className="mt-8 text-center text-xs text-muted-foreground">
            iloca · Gestão inteligente de locação
          </p>
        </div>
      </section>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-background px-4 py-8">
          <Loader2 size={24} className="animate-spin text-primary" />
        </main>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
