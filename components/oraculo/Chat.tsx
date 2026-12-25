"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useMenosMovimento } from "@/components/rito/FiguraTracos";
import { Erro } from "@/components/ui/Campo";
import { separarCamadas } from "@/lib/oraculo/camadas";
import { fontesDoTexto } from "@/lib/oraculo/fontes";
import { separarPergunta } from "@/lib/oraculo/pergunta";
import type { Selo } from "@/lib/oraculo/selos";
import { ListaConversas, type Conversa } from "./ListaConversas";
import { MarkdownOraculo, semLinks } from "./MarkdownOraculo";
import { Portal } from "./Portal";
import { Resposta } from "./Resposta";

/** A fala de Anúbis antes da primeira pergunta. Com `conversa`, é o fio que ficou solto na última. */
export type Abertura = { pergunta: string; conversa?: string };
export type Troca = { pergunta: string; texto: string; links: string[]; selos: Selo[] };
type Evento =
  | { tipo: "inicio"; threadId: string; restantes: number | null }
  | { tipo: "status"; t: string }
  | { tipo: "texto"; t: string }
  | { tipo: "acao"; nome: string; rotulo: string; href: string }
  | { tipo: "fim"; texto: string; recusou: boolean; links: string[] }
  | { tipo: "erro"; mensagem: string };

type Props = { /** Quem publica no feed pode levar a pergunta para lá. */ publica?: boolean;
  threadId?: string;
  trocas: Troca[];
  verbetes: Record<string, string>;
  restantes: number | null;
  conversas?: Conversa[];
  perguntaInicial?: string;
  abertura?: Abertura;
  /** O que fica abaixo da abertura; some quando a conversa toma a tela. */
  children?: ReactNode;
};

/**
 * Duas telas numa só. Na abertura, o portal está inteiro, no mesmo lugar e tamanho do céu do Templo. Quando a conversa
 * começa ela toma a página: o portal desce para dentro da espera, onde se vê o que Anúbis está fazendo, e, quando ele
 * fala, sobe pequeno para o topo. O portal é sempre um só; o que muda é onde ele está.
 */
export function Chat({ threadId: inicial, trocas: iniciais, verbetes, restantes: r0, conversas = [], perguntaInicial, abertura, publica = false, children }: Props) {
  const [threadId, setThreadId] = useState(inicial);
  const [trocas, setTrocas] = useState(iniciais);
  const [pergunta, setPergunta] = useState(perguntaInicial ?? "");
  const [pendente, setPendente] = useState<string | null>(null);
  const [aoVivo, setAoVivo] = useState("");
  /** O que ele já fez nesta espera; o último é o que faz agora. */
  const [feitos, setFeitos] = useState<string[]>([]);
  const [selosPendentes, setSelosPendentes] = useState<Selo[]>([]);
  const [erro, setErro] = useState<string>();
  const [restantes, setRestantes] = useState(r0);
  const enviando = useRef(false);
  const atual = useRef<HTMLLIElement>(null);
  const escrita = useRef<HTMLTextAreaElement>(null);
  const calmo = useMenosMovimento();

  // Uma conversa antiga abre na última troca; uma pergunta nova sobe para o topo, e a resposta cresce abaixo dela.
  useEffect(() => {
    if (iniciais.length > 1) atual.current?.scrollIntoView({ block: "start" });
  }, [iniciais.length]);
  useEffect(() => {
    if (pendente) atual.current?.scrollIntoView({ block: "start", behavior: calmo ? "auto" : "smooth" });
  }, [pendente, calmo]);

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
          } else if (ev.tipo === "status") {
            setFeitos((f) => (f.at(-1) === ev.t ? f : [...f, ev.t]));
          } else if (ev.tipo === "texto") {
            setAoVivo((t) => t + ev.t);
          } else if (ev.tipo === "acao") {
            selos.push({ rotulo: ev.rotulo, href: ev.href });
            setSelosPendentes([...selos]);
          } else if (ev.tipo === "fim") {
            concluiu = true;
            setTrocas((t) => [...t, { pergunta: p, texto: ev.texto, links: ev.links, selos }]);
          } else if (ev.tipo === "erro") {
            if (selos.length === 0) throw new Error(ev.mensagem);
            // Algo já foi escrito e a conversa foi guardada: mostra o que foi feito em vez de devolver a pergunta.
            concluiu = true;
            setTrocas((t) => [...t, { pergunta: p, texto: "A resposta foi interrompida.", links: [], selos }]);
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
      setFeitos([]);
      setSelosPendentes([]);
    }
  }

  const falando = aoVivo.trim();
  const ultima = trocas.at(-1);
  const espera = pendente ? "Anúbis está respondendo…" : ultima && separarPergunta(ultima.texto).pergunta ? "Responda a Anúbis…" : "Responda ou pergunte…";

  const campo = (
    <div className="oraculo-compositor">
      <Erro>{erro}</Erro>
      {restantes === 0 && !pendente && <p role="status" className="mb-3 text-center text-sm text-cinza">Você já fez as perguntas de hoje. O Oráculo volta a ouvir à meia-noite.</p>}
      <form onSubmit={perguntar} aria-busy={!!pendente} className="oraculo-campo vidro relative flex items-end gap-2 p-2.5">
        <label htmlFor="pergunta" className="sr-only">Sua mensagem para Anúbis</label>
        <textarea ref={escrita} id="pergunta" value={pergunta} onChange={(e) => setPergunta(e.target.value)} onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); }
        }} rows={1} maxLength={2000} readOnly={!!pendente} disabled={restantes === 0} placeholder={espera} className="field-sizing-content max-h-48 min-h-11 w-full resize-none border-0 bg-transparent px-2.5 py-2 font-leitura text-xl leading-snug text-pergaminho placeholder:text-cinza focus:ring-0 focus:outline-none" />
        <button type="submit" aria-label="Enviar" disabled={!!pendente || pergunta.trim().length < 2 || restantes === 0} className="oraculo-enviar flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ouro transition-opacity disabled:cursor-not-allowed disabled:opacity-35">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5"><path d="M12 19V5M6 11l6-6 6 6"/></svg>
        </button>
      </form>
    </div>
  );

  /** O portal voa de um lugar para o outro em vez de sumir e aparecer. */
  const portal = (tamanho: string, pensando = false) => (
    <motion.div layoutId={calmo ? undefined : "portal-oraculo"} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} className={`oraculo-lugar ${tamanho}`}>
      <Portal pensando={pensando} />
    </motion.div>
  );

  if (trocas.length === 0 && !pendente) {
    return (
      <div className="oraculo-tela tela-larga">
        {/* As mesmas linhas, medidas e colunas do topo do Templo (components/templo/Hoje.tsx): o círculo não sai do lugar. */}
        <div className="text-center">
          <h1 className="text-[0.9rem] font-normal! tracking-normal text-cinza!">Oráculo</h1>
          <p className="font-leitura text-[1.15rem] leading-snug text-pergaminho italic">Anúbis te escuta.</p>
        </div>
        <div className="mt-4 items-center gap-8 lg:grid lg:grid-cols-[25rem_1fr]">
          {portal("oraculo-inteiro")}
          <div className="mx-auto mt-6 w-full max-w-[36rem] md:mt-9 lg:mt-0">
            {abertura && (
              <div className="hoje-chega mb-5 text-center">
                {abertura.conversa && <p className="text-sm text-cinza">Da última vez, eu te perguntei:</p>}
                <p className="oraculo-final">{abertura.pergunta}</p>
                {abertura.conversa && <Link href={`/oraculo/${abertura.conversa}`} className="mt-1 inline-flex min-h-11 items-center text-ouro underline-offset-4 hover:underline">Continuar aquela conversa</Link>}
              </div>
            )}
            {campo}
          </div>
        </div>
        <div className="mt-10 space-y-10 empty:hidden">
          <ListaConversas conversas={conversas} atual={inicial} />
          {children}
        </div>
      </div>
    );
  }

  return (
    <div className="oraculo-tela oraculo-conversando mx-auto max-w-2xl">
      <h1 className="sr-only">Oráculo</h1>
      <div className="oraculo-topo">
        <ListaConversas conversas={conversas} atual={threadId} discreta />
        <div className="oraculo-topo-lugar">{(!pendente || falando) && portal("oraculo-pequeno", !!pendente)}</div>
        <Link href="/oraculo/perguntar" className="oraculo-topo-link justify-self-end">Nova conversa</Link>
      </div>
      <ol className="oraculo-conversa" aria-label="Conversa com o Oráculo">
        {trocas.map((t, i) => {
          const fim = i === trocas.length - 1 && !pendente;
          return (
            <li key={i} ref={fim ? atual : undefined} className={`oraculo-troca ${fim && i >= iniciais.length ? "oraculo-troca-atual oraculo-revelacao" : ""}`}>
              <p className="oraculo-pergunta">{t.pergunta}</p>
              <Fala troca={t} verbetes={verbetes} ultima={fim} publica={publica} />
            </li>
          );
        })}
        {pendente && (
          <li key={trocas.length} ref={atual} className="oraculo-troca oraculo-troca-atual">
            <p className="oraculo-pergunta">{pendente}</p>
            {falando ? (
              <div className="oraculo-pergaminho" aria-hidden="true"><MarkdownOraculo texto={semLinks(aoVivo).replace(/\[\[[^\]]*$/, "")} verbetes={verbetes} /></div>
            ) : (
              portal("oraculo-medio", true)
            )}
            <div className="oraculo-fazendo" role="status" data-falando={!!falando}>
              <p key={feitos.length} className="oraculo-agora">{falando ? "Anúbis está falando" : (feitos.at(-1) ?? "Anúbis está pensando")}</p>
              {!falando && feitos.slice(-3, -1).reverse().map((f) => <p key={f} aria-hidden="true" className="oraculo-antes">{f}</p>)}
            </div>
            <Selos selos={selosPendentes} />
          </li>
        )}
      </ol>
      {campo}
    </div>
  );
}

/** Uma resposta de Anúbis: o que ele disse, de onde veio e, à parte, a pergunta que ele deixa. */
function Fala({ troca: t, verbetes, ultima, publica }: { publica: boolean; troca: Troca; verbetes: Record<string, string>; ultima: boolean }) {
  if (!t.texto) return null;
  const { corpo, pergunta } = separarPergunta(t.texto);
  const fontes = fontesDoTexto(t.texto, t.links, verbetes);
  return (
    <>
      {corpo.trim() && <div className="oraculo-pergaminho"><Resposta camadas={separarCamadas(corpo)} verbetes={verbetes} links={t.links} /></div>}
      {fontes.length > 0 && (
        <ul className="oraculo-fontes" aria-label="Fontes desta resposta">
          {fontes.map((f) => (
            <li key={f.href}>
              {f.fora ? <a href={f.href} target="_blank" rel="noopener noreferrer" className="oraculo-fonte"><span>{f.rotulo}</span><small>{f.lugar}</small></a> : <Link href={f.href} className="oraculo-fonte"><span>{f.rotulo}</span><small>{f.lugar}</small></Link>}
            </li>
          ))}
        </ul>
      )}
      <Selos selos={t.selos} />
      {publica && <p className="mt-3 text-right"><Link href={`/forum/novo?tipo=relato3h&texto=${encodeURIComponent(t.pergunta)}`} className="text-sm text-cinza underline-offset-4 hover:text-pergaminho hover:underline">Publicar como relato</Link></p>}
      {pergunta && <p className={ultima ? "oraculo-final oraculo-final-viva" : "oraculo-final-antiga"}>{pergunta}</p>}
    </>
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
