"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useCaderno } from "@/components/caderno/CadernoProvider";
import type { Secao } from "@/lib/biblioteca/carregar";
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
  /** Um trecho ficou à vista tempo bastante para ser lido. */
  aoLer?: (ancora: string) => void;
  /** Âncora que a voz está lendo agora (destacada). */
  ativa?: string | null;
  /** "Ouvir daqui": começa a narração neste parágrafo. */
  aoOuvir?: (ancora: string) => void;
};

/** Leitura de um capítulo em pergaminho: a tradução é o texto; o original em inglês abre sob demanda. */
export function LeitorLivro({ obra, cap, secoes, idioma, notas, livro, aoLer, ativa, aoOuvir }: Props) {
  const [abertos, setAbertos] = useState<Set<string>>(new Set());
  const [lado, setLado] = useState(false);
  const raiz = useRef<HTMLOListElement>(null);
  const papel = useRef<HTMLDivElement>(null);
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

  // Progresso: a última âncora que passou pelo topo da tela fica guardada (com folga de 1 s).
  useEffect(() => {
    const lista = raiz.current;
    if (!lista || typeof IntersectionObserver === "undefined") return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const obs = new IntersectionObserver(
      (es) => {
        const visivel = es.find((e) => e.isIntersecting)?.target.getAttribute("id");
        if (!visivel) return;
        clearTimeout(timer);
        timer = setTimeout(() => {
          gravarProgresso(obra, { cap, ancora: visivel });
          leu.current?.(visivel);
        }, 1000);
      },
      { rootMargin: "0px 0px -70% 0px" },
    );
    lista.querySelectorAll("li[id]").forEach((li) => obs.observe(li));
    return () => {
      clearTimeout(timer);
      obs.disconnect();
    };
  }, [obra, cap, secoes]);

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
      </div>
    </div>
  );
}
