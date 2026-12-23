"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Menu, Plus, Send, Wrench, X } from "lucide-react";
import { Sidebar } from "@/components/layout/sidebar";
import { BuscaCadastro, type OpcaoBusca } from "@/components/ui/busca-cadastro";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { avisoErro, chamarApi, mensagemErro } from "@/lib/utils";

type Mensagem = { papel: "usuario" | "assistente"; texto: string };
type Veiculo = { id: number; placa?: string | null; frota?: string | null; marca?: string | null; modelo?: string | null };

const MAX_CARACTERES = 2000;
const EXEMPLOS = [
  "O motor está esquentando na subida. O que verificar primeiro?",
  "Quais manutenções foram feitas neste veículo?",
  "O freio está puxando para um lado. Posso continuar rodando?",
];

/** O Mecânico (protótipo): conversa com a IA sobre manutenção. A conversa vive só nesta tela, não é gravada. */
export function Mecanico() {
  const [veiculos, setVeiculos] = useState<OpcaoBusca[]>([]);
  const [veiculo, setVeiculo] = useState("");
  const [mensagens, setMensagens] = useState<Mensagem[]>([]);
  const [texto, setTexto] = useState("");
  const [pensando, setPensando] = useState(false);
  const [configurado, setConfigurado] = useState(true);
  const [restantes, setRestantes] = useState<number | null>(null);
  const [menuAberto, setMenuAberto] = useState(false);
  const [recolhida, setRecolhida] = useState(false);
  const fim = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chamarApi<{ configurado: boolean; restantes_hoje: number }>("/api/mecanico", "GET")
      .then((s) => {
        setConfigurado(s.configurado);
        setRestantes(s.restantes_hoje);
      })
      .catch(() => undefined); // a falha ao carregar já é avisada pelo sistema
    chamarApi<{ data?: Veiculo[] } | Veiculo[]>("/api/equipamentos", "GET")
      .then((r) =>
        setVeiculos(
          (Array.isArray(r) ? r : r.data ?? []).map((v) => ({
            valor: String(v.id),
            codigo: v.frota,
            placa: v.placa,
            identificacao: [v.marca, v.modelo].filter(Boolean).join(" "),
          })),
        ),
      )
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (mensagens.length > 0) fim.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [mensagens, pensando]);

  function novaConversa() {
    setMensagens([]);
    setTexto("");
  }

  async function perguntar(pergunta: string) {
    const limpa = pergunta.trim();
    if (!limpa || pensando) return;
    const conversa: Mensagem[] = [...mensagens, { papel: "usuario", texto: limpa }];
    setMensagens(conversa);
    setTexto("");
    setPensando(true);
    try {
      const r = await chamarApi<{ resposta: string; restantes_hoje: number }>("/api/mecanico/perguntar", "POST", {
        mensagens: conversa,
        equipamento_id: veiculo ? Number(veiculo) : null,
      });
      setMensagens([...conversa, { papel: "assistente", texto: r.resposta }]);
      setRestantes(r.restantes_hoje);
    } catch (erro) {
      // devolve a pergunta ao campo para tentar de novo
      setMensagens(mensagens);
      setTexto(limpa);
      avisoErro(mensagemErro(erro));
    } finally {
      setPensando(false);
    }
  }

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    perguntar(texto);
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="fixed inset-y-0 left-0 z-40 hidden md:flex"><Sidebar collapsed={recolhida} onCollapsedChange={setRecolhida} /></div>
      {menuAberto && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMenuAberto(false)} />
          <div className="relative z-10 flex h-full">
            <Sidebar onClose={() => setMenuAberto(false)} />
            <button type="button" onClick={() => setMenuAberto(false)} aria-label="Fechar menu" className="absolute left-[calc(100%+12px)] top-4 rounded-lg bg-card p-2"><X className="h-5 w-5" /></button>
          </div>
        </div>
      )}
      <div className={`flex h-dvh flex-col transition-[padding-left] duration-300 ${recolhida ? "md:pl-18" : "md:pl-65"}`}>
        <header className="flex min-h-20 shrink-0 items-center justify-between gap-4 border-b border-border px-4 py-4 sm:px-6 lg:px-9">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setMenuAberto(true)} aria-label="Abrir menu" className="rounded-xl border border-border bg-card p-2 md:hidden"><Menu className="h-4 w-4" /></button>
            <h1 className="text-lg font-bold sm:text-2xl">O Mecânico</h1>
            <span className="rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground">Em teste</span>
          </div>
          <Button variant="outline" onClick={novaConversa} disabled={pensando || mensagens.length === 0}><Plus className="mr-2 h-4 w-4" />Nova conversa</Button>
        </header>

        <main className="mx-auto flex min-h-0 w-full max-w-4xl flex-1 flex-col gap-4 p-4 sm:p-6">
          <div className="space-y-1.5">
            <Label htmlFor="mecanico-veiculo">Veículo (opcional)</Label>
            {/* trocar de veículo no meio da conversa misturaria dois históricos */}
            <BuscaCadastro id="mecanico-veiculo" opcoes={veiculos} valor={veiculo} disabled={pensando} onSelecionar={(v) => { setVeiculo(v); setMensagens([]); }} placeholder="Escolha para usar o histórico de OS dele" vazio="Nenhum veículo encontrado." />
          </div>

          {!configurado && (
            <p className="rounded-lg border border-amber-400 bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
              A chave da IA ainda não foi configurada no servidor (IA_API_KEY).
            </p>
          )}

          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto rounded-xl border border-border bg-card p-4" aria-live="polite">
            {mensagens.length === 0 && (
              <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
                <Wrench className="h-8 w-8 text-primary" />
                <p className="text-sm text-muted-foreground">Conte o problema: o que acontece, quando começou e se há luz acesa no painel.</p>
                <div className="flex flex-col gap-2">
                  {EXEMPLOS.map((e) => (
                    <button key={e} type="button" disabled={!configurado} onClick={() => perguntar(e)} className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted disabled:opacity-50">{e}</button>
                  ))}
                </div>
              </div>
            )}
            {mensagens.map((m, i) => (
              <div key={i} className={`flex ${m.papel === "usuario" ? "justify-end" : "justify-start"}`}>
                <p className={`max-w-[85%] whitespace-pre-wrap wrap-break-word rounded-xl px-4 py-2.5 text-sm ${m.papel === "usuario" ? "bg-primary text-primary-foreground" : "bg-muted"}`}>{m.texto}</p>
              </div>
            ))}
            {pensando && <p className="text-sm text-muted-foreground">Analisando...</p>}
            <div ref={fim} />
          </div>

          <form onSubmit={enviar} className="flex items-end gap-2">
            <textarea
              aria-label="Sua pergunta"
              rows={2}
              maxLength={MAX_CARACTERES}
              value={texto}
              disabled={!configurado}
              onChange={(e) => setTexto(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  perguntar(texto);
                }
              }}
              placeholder="Descreva o problema..."
              className="min-h-12 flex-1 resize-none rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
            <Button type="submit" disabled={!configurado || pensando || !texto.trim()} aria-label="Enviar" className="h-12"><Send className="h-4 w-4" /></Button>
          </form>
          <p className="text-xs text-muted-foreground">
            A IA pode errar: trate as respostas como hipóteses e confirme com um profissional. Não escreva dados pessoais. A conversa não fica salva.
            {restantes !== null && ` Perguntas restantes hoje: ${restantes}.`}
          </p>
        </main>
      </div>
    </div>
  );
}
