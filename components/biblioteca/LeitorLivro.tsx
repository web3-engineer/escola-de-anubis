"use client";

import { useEffect, useRef, useState } from "react";
import type { Secao } from "@/lib/biblioteca/carregar";
import { gravarProgresso } from "@/lib/biblioteca/preferencias";
import { ControleLetra } from "./ControleLetra";

type Props = {
  obra: string;
  cap: number;
  secoes: Secao[];
  /** Âncora que a voz está lendo agora (destacada). */
  ativa?: string | null;
  /** "Ouvir daqui": começa a narração neste parágrafo. */
  aoOuvir?: (ancora: string) => void;
};

/** Leitura de um capítulo em pergaminho: a tradução é o texto; o original em inglês abre sob demanda. */
export function LeitorLivro({ obra, cap, secoes, ativa, aoOuvir }: Props) {
  const [abertos, setAbertos] = useState<Set<string>>(new Set());
  const [lado, setLado] = useState(false);
  const raiz = useRef<HTMLOListElement>(null);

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
        timer = setTimeout(() => gravarProgresso(obra, { cap, ancora: visivel }), 1000);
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
    <div className="mt-6">
      <div className="sticky top-[calc(4.75rem+1px+env(safe-area-inset-top))] z-10 -mx-1 mb-4 md:top-[env(safe-area-inset-top)] flex items-center justify-between gap-3 bg-noite/90 px-1 py-2 backdrop-blur">
        <ControleLetra />
        <label className="hidden items-center gap-2 text-sm text-cinza md:flex">
          <input type="checkbox" checked={lado} onChange={(e) => setLado(e.target.checked)} className="accent-[var(--color-ouro)]" />
          Original ao lado
        </label>
      </div>
      <div className="pergaminho px-5 py-8 sm:px-10 sm:py-12">
        <ol ref={raiz} className="pergaminho-texto space-y-5 font-leitura">
          {secoes.map((s) => {
            const nota = s.ancora.startsWith("nota-");
            const mostrarOriginal = lado || abertos.has(s.ancora);
            return (
              <li key={s.ancora} id={s.ancora} data-ativa={ativa === s.ancora} className={`group scroll-mt-[calc(9rem+env(safe-area-inset-top))] rounded-sm md:scroll-mt-[calc(6rem+env(safe-area-inset-top))] px-2 py-1 transition-colors target:bg-[rgb(192_57_43/0.12)] ${nota ? "text-[0.85em] opacity-85" : ""} ${lado ? "md:grid md:grid-cols-2 md:gap-8" : ""}`}>
                <p className="whitespace-pre-line">{s.traducao}</p>
                {mostrarOriginal && (
                  <p lang="en" className={`whitespace-pre-line text-[0.85em] text-[#49321e] italic ${lado ? "mt-2 md:mt-0" : "mt-2 border-l-2 border-[#b08d57] pl-3"}`}>
                    {s.original}
                  </p>
                )}
                <div className="flex flex-wrap gap-x-5 font-titulo text-[0.7rem] tracking-[0.15em] text-[#543819] opacity-100 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                  <a href={`#${s.ancora}`} className="py-2" aria-label={`Link para ${s.ancora}`}>{s.ancora.replace("-", ":")}</a>
                  {!lado && (
                    <button type="button" className="py-2" onClick={() => alternar(s.ancora)} aria-expanded={abertos.has(s.ancora)}>
                      {abertos.has(s.ancora) ? "FECHAR ORIGINAL" : "VER ORIGINAL (EN)"}
                    </button>
                  )}
                  {aoOuvir && (
                    <button type="button" className="py-2" onClick={() => aoOuvir(s.ancora)}>OUVIR DAQUI</button>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
