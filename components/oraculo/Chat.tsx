"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Olho } from "./Olho";
import { Erro } from "@/components/ui/Campo";
import type { Camadas } from "@/lib/oraculo/camadas";
import type { Selo } from "@/lib/oraculo/selos";
import { MarkdownOraculo, semLinks } from "./MarkdownOraculo";
import { Resposta } from "./Resposta";

/** A fala de Anúbis antes da primeira pergunta. Com `conversa`, é o fio que ficou solto na última. */
export type Abertura = { pergunta: string; conversa?: string };
export type Troca = { pergunta: string; camadas: Camadas | null; texto: string; links: string[]; selos: Selo[] };
type Evento =
  | { tipo: "inicio"; threadId: string; restantes: number | null }
  | { tipo: "status"; t: string }
  | { tipo: "texto"; t: string }
  | { tipo: "acao"; nome: string; rotulo: string; href: string }
  | { tipo: "fim"; texto: string; camadas: Camadas; recusou: boolean; links: string[] }
  | { tipo: "erro"; mensagem: string };

export function Chat({ threadId: inicial, trocas: iniciais, verbetes, restantes: r0, perguntaInicial, abertura }: { threadId?: string; trocas: Troca[]; verbetes: Record<string, string>; restantes: number | null; perguntaInicial?: string; abertura?: Abertura }) {
  const [threadId, setThreadId] = useState(inicial);
  const [trocas, setTrocas] = useState(iniciais);
  const [pergunta, setPergunta] = useState(perguntaInicial ?? "");
  const [pendente, setPendente] = useState<string | null>(null);
  const [aoVivo, setAoVivo] = useState("");
  const [selosPendentes, setSelosPendentes] = useState<Selo[]>([]);
  const [erro, setErro] = useState<string>();
  const [restantes, setRestantes] = useState(r0);
  const enviando = useRef(false);

  async function perguntar(e: React.FormEvent) {
    e.preventDefault();
    const p = pergunta.trim();
    if (p.length < 2 || enviando.current || restantes === 0) return;
    enviando.current = true;
    setErro(undefined);
    setPendente(p);
    setPergunta("");
    try {
      const res = await fetch("/api/oraculo", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ threadId, pergunta: p, fuso: Intl.DateTimeFormat().resolvedOptions().timeZone }) });
      if (!res.ok || !res.body) {
        const j = (await res.json().catch(() => ({}))) as { erro?: string };
        throw new Error(j.erro ?? "O Oráculo não respondeu.");
      }
      const leitor = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let resto = "";
      let novoId = threadId;
      let concluiu = false;
      const selos: Selo[] = [];
      for (;;) {
        const { value, done } = await leitor.read();
        if (done) break;
        resto += value;
        const linhas = resto.split("\n");
        resto = linhas.pop() ?? "";
        for (const linha of linhas.filter(Boolean)) {
          const ev = JSON.parse(linha) as Evento;
          if (ev.tipo === "inicio") {
            novoId = ev.threadId;
            setRestantes(ev.restantes);
          } else if (ev.tipo === "texto") {
            setAoVivo((t) => t + ev.t);
          } else if (ev.tipo === "acao") {
            selos.push({ rotulo: ev.rotulo, href: ev.href });
            setSelosPendentes([...selos]);
          } else if (ev.tipo === "fim") {
            concluiu = true;
            setTrocas((t) => [...t, { pergunta: p, camadas: ev.camadas, texto: ev.texto, links: ev.links, selos }]);
          } else if (ev.tipo === "erro") {
            if (selos.length === 0) throw new Error(ev.mensagem);
            // Algo já foi escrito e a conversa foi guardada: mostra o que foi feito em vez de devolver a pergunta.
            concluiu = true;
            setTrocas((t) => [...t, { pergunta: p, camadas: null, texto: "A resposta foi interrompida.", links: [], selos }]);
            setErro(ev.mensagem);
          }
        }
      }
      if (!concluiu) throw new Error("A resposta foi interrompida. Tente novamente.");
      if (novoId && novoId !== threadId) {
        setThreadId(novoId);
        window.history.replaceState(window.history.state, "", `/oraculo/${novoId}`);
      }
    } catch (e) {
      setErro(e instanceof Error ? e.message : "O Oráculo não respondeu.");
      setPergunta(p);
    } finally {
      enviando.current = false;
      setPendente(null);
      setAoVivo("");
      setSelosPendentes([]);
    }
  }

  const campo = (
    <div className="oraculo-compositor">
      <form onSubmit={perguntar} aria-busy={!!pendente} className={`oraculo-campo vidro relative flex items-end gap-3 p-3 sm:p-4 ${pendente ? "oraculo-campo-pensando" : ""}`}>
        {pendente ? (
          <div className="w-full px-2 py-2" role="status" aria-live="polite">
            <div className="flex items-center gap-3 font-titulo text-sm tracking-wide text-ouro"><span aria-hidden="true">✧</span> {aoVivo ? "Anúbis está falando" : "Anúbis está pensando"}</div>
            <div className="oraculo-progresso mt-3" role="progressbar" aria-label="Preparando resposta"><span /></div>
          </div>
        ) : (
          <>
            <label htmlFor="pergunta" className="sr-only">Sua mensagem para Anúbis</label>
            <textarea id="pergunta" value={pergunta} onChange={(e) => setPergunta(e.target.value)} onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); }
            }} rows={2} maxLength={2000} disabled={restantes === 0} placeholder={trocas.length ? "Responda ou pergunte…" : "Responda ou escreva a sua pergunta…"} className="min-h-12 w-full resize-y border-0 bg-transparent px-2 py-2 font-leitura text-xl text-pergaminho placeholder:text-cinza focus:ring-0 focus:outline-none" />
            <button type="submit" aria-label="Enviar" disabled={pergunta.trim().length < 2 || restantes === 0} className="oraculo-enviar flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ouro transition-opacity disabled:cursor-not-allowed disabled:opacity-35">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5"><path d="M12 19V5M6 11l6-6 6 6"/></svg>
            </button>
          </>
        )}
      </form>
      <Erro>{erro}</Erro>
      {restantes === 0 && <p role="status" className="mt-3 text-center text-sm text-cinza">Você já fez as perguntas de hoje. O Oráculo volta a ouvir à meia-noite.</p>}
    </div>
  );

  return (
    <div className="oraculo-portal relative mx-auto max-w-2xl">
      <Olho pensando={!!pendente} />
      {(trocas.length > 0 || threadId) && <div className="mb-5 flex justify-end"><Link href="/oraculo/perguntar" className="font-titulo text-sm text-ouro underline-offset-4 hover:underline">+ Nova conversa</Link></div>}
      {trocas.length === 0 && !pendente && abertura && (
        <div className="mt-3 mb-6 text-center">
          {abertura.conversa && <p className="text-sm text-cinza">Da última vez, eu te perguntei:</p>}
          <p className="mx-auto mt-1 max-w-[30ch] font-leitura text-[1.6rem] leading-snug text-balance text-pergaminho">{abertura.pergunta}</p>
          {abertura.conversa && <Link href={`/oraculo/${abertura.conversa}`} className="mt-2 inline-flex min-h-11 items-center text-ouro underline-offset-4 hover:underline">Continuar aquela conversa</Link>}
        </div>
      )}
      {trocas.length === 0 && campo}
      <ol className="oraculo-conversa space-y-7 empty:hidden" aria-label="Conversa com o Oráculo">
        {trocas.map((t, i) => (
          <li key={i} className={i >= iniciais.length ? "oraculo-revelacao" : ""}>
            <p className="oraculo-pergunta mb-3 font-leitura text-lg wrap-anywhere text-pergaminho">{t.pergunta}</p>
            <div className="oraculo-pergaminho">
              {t.camadas ? <Resposta camadas={t.camadas} verbetes={verbetes} links={t.links} /> : <MarkdownOraculo texto={t.texto} verbetes={verbetes} links={t.links} />}
            </div>
            <Selos selos={t.selos} />
            <Link href={`/forum/novo?tipo=relato3h&texto=${encodeURIComponent(t.pergunta)}`} className="mt-3 inline-block text-sm text-cinza underline-offset-4 hover:text-pergaminho hover:underline">Publicar como relato no meu perfil</Link>
          </li>
        ))}
        {pendente && <li><p className="oraculo-pergunta font-leitura text-lg wrap-anywhere text-pergaminho">{pendente}</p>{aoVivo.trim() && <div className="oraculo-pergaminho mt-3" aria-hidden="true"><MarkdownOraculo texto={semLinks(aoVivo).replace(/\[\[[^\]]*$/, "")} verbetes={verbetes} /></div>}<Selos selos={selosPendentes} /></li>}
      </ol>
      {trocas.length > 0 && <div className="mt-7">{campo}</div>}
    </div>
  );
}

/** O que Anúbis fez no app durante a resposta, discreto, com o caminho para ver. */
function Selos({ selos }: { selos: Selo[] }) {
  if (selos.length === 0) return null;
  return (
    <ul className="mt-3 space-y-1" aria-label="O que o Oráculo registrou">
      {selos.map((s, i) => (
        <li key={i} className="text-sm text-cinza">
          <span aria-hidden="true">✧ </span>{s.rotulo} · <Link href={s.href} className="underline-offset-4 hover:text-pergaminho hover:underline">abrir</Link>
        </li>
      ))}
    </ul>
  );
}
