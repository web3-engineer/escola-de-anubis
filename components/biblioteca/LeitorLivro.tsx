"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useCaderno } from "@/components/caderno/CadernoProvider";
import type { Secao } from "@/lib/biblioteca/carregar";
import { parteLida, type Faixa } from "@/lib/biblioteca/lugar";
import { gravarProgresso } from "@/lib/biblioteca/preferencias";
import { rotuloAncora } from "@/lib/livros/tipos";
import { ControleLetra } from "./ControleLetra";
import { IconeIngles, IconeNota, IconeTocar } from "./icones";
import { useOndas } from "./useOndas";

type Props = {
  obra: string;
  cap: number;
  secoes: Secao[];
  /** Língua do texto que se lê (os livros da Escola estão em português). */
  idioma: string;
  /** Quantas notas a pessoa tem em cada trecho. */
  notas: Record<string, number>;
  /** O livro deste capítulo: o caminho de volta, no topo da leitura. */
  livro: { titulo: string; href: string };
  /** O pedaço do livro que este capítulo ocupa. */
  faixa: Faixa;
  /** Um trecho ficou à vista tempo bastante para ser lido. */
  aoLer?: (ancora: string) => void;
  /** Âncora que a voz está lendo agora (destacada). */
  ativa?: string | null;
  /** A voz está lendo agora: o lugar da pessoa é o da voz. */
  ouvindo?: boolean;
  /** A voz leu o capítulo até o fim. */
  ouviuTudo?: boolean;
  /** "Ouvir daqui": começa a narração neste parágrafo. */
  aoOuvir?: (ancora: string) => void;
};

/** Leitura de um capítulo em pergaminho: a tradução é o texto; o original em inglês abre sob demanda. */
export function LeitorLivro({ obra, cap, secoes, idioma, notas, livro, faixa, aoLer, ativa, ouvindo, ouviuTudo, aoOuvir }: Props) {
  const [abertos, setAbertos] = useState<Set<string>>(new Set());
  const [lado, setLado] = useState(false);
  const raiz = useRef<HTMLOListElement>(null);
  const papel = useRef<HTMLDivElement>(null);
  const fim = useRef<HTMLDivElement>(null);
  const { abrir } = useCaderno();
  const temOriginal = secoes.some((s) => s.original);
  useOndas(papel);
  const leu = useRef(aoLer);
  useEffect(() => {
    leu.current = aoLer;
  }, [aoLer]);

  const alternar = (a: string) =>
    setAbertos((s) => {
      const n = new Set(s);
      if (n.has(a)) n.delete(a);
      else n.add(a);
      return n;
    });

  const { de, ate } = faixa;
  const naVoz = useRef(false);
  // Ouvindo, o lugar anda com a voz, também com a tela apagada ou o app no fundo, quando nada rola.
  useEffect(() => {
    naVoz.current = Boolean(ativa && (ouvindo || ouviuTudo));
    if (ativa && naVoz.current) gravarProgresso(obra, { cap, ancora: ativa, parte: ouviuTudo ? ate : parteLida({ de, ate }, secoes, ativa) });
  }, [obra, cap, secoes, de, ate, ativa, ouvindo, ouviuTudo]);

  // Lendo, fica guardada a última âncora que passou pelo topo da tela (com folga de 1 s, ou na hora, se a página fecha).
  useEffect(() => {
    const lista = raiz.current;
    if (!lista || typeof IntersectionObserver === "undefined") return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    // Só abrir já é estar aqui: no trecho do link, ou no primeiro.
    const doLink = secoes.find((s) => `#${encodeURIComponent(s.ancora)}` === window.location.hash || `#${s.ancora}` === window.location.hash);
    let aqui = (doLink ?? secoes[0])?.ancora;
    const avista = new Set<Element>();
    let noFim = false;
    let mudou = false;
    const guardar = () => {
      clearTimeout(timer);
      if (!mudou || !aqui) return;
      mudou = false;
      if (!naVoz.current) gravarProgresso(obra, { cap, ancora: aqui, parte: noFim ? ate : parteLida({ de, ate }, secoes, aqui) });
    };
    const marcar = () => {
      mudou = true;
      clearTimeout(timer);
      timer = setTimeout(() => {
        guardar();
        if (aqui) leu.current?.(aqui);
      }, 1000);
    };
    const trechos = [...lista.querySelectorAll("li[id]")];
    let obs: IntersectionObserver | undefined;
    let largura = 0;
    // A faixa vigiada começa logo abaixo de onde um link deixa o trecho (scroll-margin), depois da barra do topo.
    const vigiar = () => {
      if (window.innerWidth === largura || !trechos[0]) return;
      largura = window.innerWidth;
      obs?.disconnect();
      avista.clear();
      const topo = Math.ceil(parseFloat(getComputedStyle(trechos[0]).scrollMarginTop) || 0) + 4;
      const altura = window.innerHeight;
      const base = Math.max(0, altura - Math.max(topo + 60, Math.round(altura * 0.3)));
      obs = new IntersectionObserver(
        (es) => {
          for (const e of es) avista[e.isIntersecting ? "add" : "delete"](e.target);
          const visivel = trechos.find((t) => avista.has(t))?.id;
          if (!visivel || visivel === aqui) return;
          aqui = visivel;
          marcar();
        },
        { rootMargin: `-${topo}px 0px -${base}px 0px` },
      );
      trechos.forEach((t) => obs!.observe(t));
    };
    vigiar();
    marcar();
    window.addEventListener("resize", vigiar);
    // Os últimos trechos nunca chegam ao topo da tela: ver o fim da folha é ter lido o capítulo.
    const obsFim = new IntersectionObserver((es) => {
      const agora = es.some((e) => e.isIntersecting);
      if (agora === noFim) return;
      noFim = agora;
      marcar();
    });
    if (fim.current) obsFim.observe(fim.current);
    const saindo = () => void (document.visibilityState === "hidden" && guardar());
    window.addEventListener("pagehide", guardar);
    document.addEventListener("visibilitychange", saindo);
    return () => {
      guardar();
      obs?.disconnect();
      window.removeEventListener("resize", vigiar);
      obsFim.disconnect();
      window.removeEventListener("pagehide", guardar);
      document.removeEventListener("visibilitychange", saindo);
    };
  }, [obra, cap, secoes, de, ate]);

  useEffect(() => {
    if (ativa) document.getElementById(ativa)?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [ativa]);

  return (
    <div className="mt-4">
      {/* Uma linha só: voltar ao livro, tamanho da letra e o original. */}
      <div className="sticky top-[calc(4.75rem+1px+env(safe-area-inset-top))] z-10 -mx-5 mb-4 flex items-center gap-2 bg-noite/92 px-5 py-1.5 backdrop-blur md:top-[env(safe-area-inset-top)] md:-mx-1 md:px-1">
        <Link href={livro.href} aria-label={`Voltar a ${livro.titulo}`} className="min-w-0 flex-1 truncate py-2 text-sm text-cinza hover:text-pergaminho">← {livro.titulo}</Link>
        <ControleLetra />
        <button type="button" onClick={() => abrir()} aria-label="Abrir o caderno" title="Caderno" className="pilula-leitura w-11 justify-center transition-colors hover:bg-ouro/15 md:hidden"><IconeNota /></button>
        {temOriginal && <button type="button" aria-pressed={lado} aria-label="Original em inglês em todos os trechos" title="Original em inglês" onClick={() => setLado(!lado)} className="pilula-leitura gap-1.5 px-3 font-titulo text-[0.85rem] font-semibold transition-colors hover:bg-ouro/15">
          <IconeIngles /> EN
        </button>}
      </div>
      <div ref={papel} className="pergaminho px-5 py-8 sm:px-10 sm:py-12">
        <ol ref={raiz} className="pergaminho-texto space-y-5 font-leitura">
          {secoes.map((s) => {
            const nota = s.ancora.startsWith("nota-");
            const mostrarOriginal = Boolean(s.original) && (lado || abertos.has(s.ancora));
            const minhas = notas[s.ancora] ?? 0;
            return (
              <li key={s.ancora} id={s.ancora} data-ativa={ativa === s.ancora} className={`group relative scroll-mt-[calc(9rem+env(safe-area-inset-top))] rounded-sm md:scroll-mt-[calc(6rem+env(safe-area-inset-top))] px-2 py-1 transition-colors target:bg-[rgb(192_57_43/0.12)] ${nota ? "text-[0.85em] opacity-85" : ""} ${lado ? "md:grid md:grid-cols-2 md:gap-8" : ""}`}>
                <p data-texto lang={idioma === "pt" ? undefined : idioma} className="whitespace-pre-line">{s.traducao}</p>
                {mostrarOriginal && (
                  <p lang="en" className={`whitespace-pre-line text-[0.85em] text-[#49321e] italic ${lado ? "mt-2 md:mt-0" : "mt-2 border-l-2 border-[#b08d57] pl-3"}`}>
                    {s.original}
                  </p>
                )}
                <div className="mt-1 flex items-center gap-2 text-[#543819]">
                  <a href={`#${s.ancora}`} className="py-2 pr-1 font-titulo text-[0.75rem] tracking-[0.08em]" aria-label={`Link para ${rotuloAncora(s.ancora)}`}>{rotuloAncora(s.ancora)}</a>
                  {!lado && s.original && (
                    <button type="button" className="botao-trecho gap-1 px-2" onClick={() => alternar(s.ancora)} aria-expanded={abertos.has(s.ancora)} aria-label={abertos.has(s.ancora) ? "Fechar o original em inglês" : "Ver o original em inglês"} title="Original em inglês">
                      <IconeIngles tamanho={15} /> EN
                    </button>
                  )}
                  {aoOuvir && (
                    <button type="button" className="botao-trecho w-8" onClick={() => aoOuvir(s.ancora)} aria-label="Ouvir daqui" title="Ouvir daqui"><IconeTocar tamanho={14} /></button>
                  )}
                  <button type="button" className="botao-trecho min-w-8 gap-1 px-1.5" data-tem={minhas > 0} onClick={() => abrir({ ancora: s.ancora })} aria-label={minhas ? `Ver ${minhas === 1 ? "sua nota" : `suas ${minhas} notas`} neste trecho` : "Anotar neste trecho"} title={minhas ? "Suas notas neste trecho" : "Anotar neste trecho"}>
                    <IconeNota tamanho={14} cheio={minhas > 0} />{minhas > 1 && minhas}
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
        <div ref={fim} data-fim aria-hidden className="h-px" />
      </div>
    </div>
  );
}
