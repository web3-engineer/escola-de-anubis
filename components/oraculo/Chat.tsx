"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Olho } from "./Olho";
import { Erro } from "@/components/ui/Campo";
import { separarCamadas, type Camadas } from "@/lib/oraculo/camadas";
import { MarkdownOraculo, semLinks } from "./MarkdownOraculo";
import { Resposta } from "./Resposta";

export type Troca = { pergunta: string; camadas: Camadas | null; texto: string; links: string[] };

type Evento =
  | { tipo: "inicio"; threadId: string; restantes: number | null }
  | { tipo: "status"; t: string }
  | { tipo: "texto"; t: string }
  | { tipo: "fim"; texto: string; camadas: Camadas; recusou: boolean; links: string[] }
  | { tipo: "erro"; mensagem: string };

export function Chat({ threadId: inicial, trocas: iniciais, verbetes, restantes: r0, perguntaInicial }: { threadId?: string; trocas: Troca[]; verbetes: Record<string, string>; restantes: number | null; perguntaInicial?: string }) {
  const router = useRouter();
  const [threadId, setThreadId] = useState(inicial);
  const [trocas, setTrocas] = useState(iniciais);
  const [pergunta, setPergunta] = useState(perguntaInicial ?? "");
  const [parcial, setParcial] = useState<{ pergunta: string; texto: string } | null>(null);
  const [erro, setErro] = useState<string>();
  const [restantes, setRestantes] = useState(r0);
  const fim = useRef<HTMLDivElement>(null);

  async function perguntar(e: React.FormEvent) {
    e.preventDefault();
    const p = pergunta.trim();
    if (p.length < 2 || parcial) return;
    setErro(undefined);
    setParcial({ pergunta: p, texto: "" });
    setPergunta("");
    try {
      const res = await fetch("/api/oraculo", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ threadId, pergunta: p }) });
      if (!res.ok || !res.body) {
        const j = (await res.json().catch(() => ({}))) as { erro?: string };
        throw new Error(j.erro ?? "O Oráculo não respondeu.");
      }
      const leitor = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let resto = "";
      let novoId = threadId;
      let concluiu = false;
      for (;;) {
        const { value, done } = await leitor.read();
        if (done) break;
        resto += value;
        const linhas = resto.split("\n");
        resto = linhas.pop() ?? "";
        for (const l of linhas.filter(Boolean)) {
          const ev = JSON.parse(l) as Evento;
          if (ev.tipo === "inicio") {
            novoId = ev.threadId;
            setRestantes(ev.restantes);
          } else if (ev.tipo === "texto") setParcial((x) => x && { ...x, texto: x.texto + ev.t });
          else if (ev.tipo === "fim") {
            concluiu = true;
            setTrocas((t) => [...t, { pergunta: p, camadas: ev.camadas, texto: ev.texto, links: ev.links }]);
            setParcial(null);
          } else if (ev.tipo === "erro") throw new Error(ev.mensagem);
        }
      }
      if (!concluiu) throw new Error("A resposta foi interrompida. Tente novamente.");
      if (novoId && novoId !== threadId) {
        setThreadId(novoId);
        router.replace(`/oraculo/${novoId}`, { scroll: false });
      }
    } catch (e) {
      setErro(e instanceof Error ? e.message : "O Oráculo não respondeu.");
      setPergunta(p);
      setParcial(null);
    }
    requestAnimationFrame(() => fim.current?.scrollIntoView({ behavior: "smooth" }));
  }

  return (
    <div>
      <div className="oraculo-portal relative mx-auto max-w-2xl">
        <Olho pensando={!!parcial} />
        <span className="sr-only" role="status">{parcial ? "O Oráculo está preparando sua resposta." : ""}</span>
        <form onSubmit={perguntar} className="oraculo-campo vidro relative flex items-end gap-3 p-3 sm:p-4">
          <label htmlFor="pergunta" className="sr-only">Sua pergunta ao Oráculo</label>
          <textarea
            id="pergunta"
            value={pergunta}
            onChange={(e) => setPergunta(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
            rows={2}
            maxLength={2000}
            placeholder="Escreva sua pergunta…"
            className="min-h-12 w-full resize-y border-0 bg-transparent px-2 py-2 font-leitura text-xl text-pergaminho placeholder:text-cinza focus:ring-0 focus:outline-none"
          />
          <button type="submit" aria-label={parcial ? "Aguardando resposta" : "Enviar pergunta"} title={parcial ? "Aguardando resposta" : "Enviar pergunta"} disabled={!!parcial || pergunta.trim().length < 2 || restantes === 0} className="oraculo-enviar flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ouro transition-opacity disabled:cursor-not-allowed disabled:opacity-35">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5"><path d="M12 19V5M6 11l6-6 6 6"/></svg>
          </button>
        </form>
        <Erro>{erro}</Erro>
        {restantes === 0 && <p role="status" className="mt-3 text-center text-sm text-cinza">Você já fez as perguntas de hoje. O Oráculo volta a ouvir à meia-noite.</p>}
      </div>
      <ol className="mt-10 space-y-10 empty:mt-0">
        {trocas.map((t, i) => (
          <li key={i}>
            <p className="mb-4 border-l-2 border-brasa pl-4 font-leitura text-xl wrap-anywhere text-pergaminho italic">{t.pergunta}</p>
            {t.camadas ? <Resposta camadas={t.camadas} verbetes={verbetes} links={t.links} /> : <MarkdownOraculo texto={t.texto} verbetes={verbetes} links={t.links} />}
            <Link
              href={`/forum/novo?tipo=relato3h&texto=${encodeURIComponent(t.pergunta)}`}
              className="mt-4 inline-block text-sm text-cinza underline-offset-4 hover:text-pergaminho hover:underline"
            >
              Publicar como relato no Fórum
            </Link>
          </li>
        ))}
        {parcial && (
          <li aria-live="polite">
            <p className="mb-4 border-l-2 border-brasa pl-4 font-leitura text-xl wrap-anywhere text-pergaminho italic">{parcial.pergunta}</p>
            {parcial.texto && (
              <div className="font-leitura text-[1.15rem] leading-relaxed whitespace-pre-wrap text-pergaminho/95">
                {separarCamadas(semLinks(parcial.texto)).antiga || semLinks(parcial.texto)}
              </div>
            )}
          </li>
        )}
      </ol>
      <div ref={fim} />


    </div>
  );
}
