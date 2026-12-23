"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { CeuEmCena } from "@/lib/ceu/palco";

/** Quanto o céu leva para se desfazer (o mesmo de .ceu-cena em globals.css). */
const DESPEDIDA = 1400;

/** A data por extenso, como numa dedicatória. */
export function legendaDoCeu(data: string, hora: string | null) {
  const dia = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${data}T00:00:00Z`));
  return hora ? `${dia}, às ${hora}` : `A noite de ${dia}`;
}

/** O céu do nascimento em tela cheia: a noite gira, para naquele minuto e as constelações se desenham. */
export function CeuDoNascimento({ ceu, chegou, aoSair }: { ceu: CeuEmCena; chegou: boolean; aoSair: () => void }) {
  const fundo = useRef<HTMLCanvasElement>(null);
  const tracos = useRef<HTMLCanvasElement>(null);
  const titulo = useRef<HTMLParagraphElement>(null);
  const pularRef = useRef<HTMLButtonElement>(null);
  const [parou, setParou] = useState(false);
  const [visto, setVisto] = useState(false);
  const saindo = visto && chegou;
  const { momento, cidade } = ceu;

  useEffect(() => {
    let vivo = true;
    let parar = () => {};
    const fim = () => vivo && setVisto(true);
    import("@/lib/ceu/cena")
      .then(({ iniciarCeu }) => {
        if (!vivo) return;
        const fonte = getComputedStyle(titulo.current!).fontFamily;
        parar = iniciarCeu({ fundo: fundo.current!, tracos: tracos.current!, momento, fonte, aoParar: () => vivo && setParou(true), aoFim: fim });
      })
      .catch(fim); // sem a cena, o rito segue
    return () => {
      vivo = false;
      parar();
    };
  }, [momento]);

  // Quem abriu a cena pode estar esperando ela terminar (ver RitoNascimento).
  useEffect(() => {
    if (visto) ceu.visto();
  }, [visto, ceu]);

  // Enquanto o céu está em cena, o cartão de baixo some e ninguém o alcança.
  useEffect(() => {
    if (saindo) {
      const t = setTimeout(aoSair, DESPEDIDA);
      return () => clearTimeout(t);
    }
    pularRef.current?.focus({ preventScroll: true });
    const pagina = document.querySelector("main");
    const rolagem = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    pagina?.setAttribute("data-ceu", "");
    pagina?.setAttribute("inert", "");
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") setVisto(true);
      if (e.key === "Tab") e.preventDefault(); // "Pular" é o único controle
    };
    window.addEventListener("keydown", tecla);
    return () => {
      document.body.style.overflow = rolagem;
      pagina?.removeAttribute("data-ceu");
      pagina?.removeAttribute("inert");
      window.removeEventListener("keydown", tecla);
      pagina?.querySelector<HTMLElement>("[data-foco], .rito-cartao h1")?.focus({ preventScroll: true });
    };
  }, [saindo, aoSair]);

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="O céu do seu nascimento" data-saindo={saindo} className="ceu-cena fixed inset-0 z-[100] overflow-hidden">
      <canvas ref={fundo} aria-hidden className="absolute inset-0 h-full w-full" />
      <canvas ref={tracos} aria-hidden className="absolute inset-0 h-full w-full" />
      <div className="ceu-legenda absolute inset-x-6 bottom-[max(4.75rem,11dvh)] text-center" data-parou={parou}>
        <p ref={titulo} className="font-titulo text-[1.5rem] leading-tight tracking-[0.04em] text-balance">O céu de {cidade}</p>
        <p className="mt-2 font-leitura text-[1.25rem] italic">{legendaDoCeu(momento.data, momento.hora)}</p>
      </div>
      {!visto && (
        <button ref={pularRef} type="button" onClick={() => setVisto(true)} className="ceu-pular absolute right-[max(1rem,env(safe-area-inset-right))] bottom-[max(1rem,env(safe-area-inset-bottom))] px-4 py-3 text-sm underline underline-offset-4">
          Pular
        </button>
      )}
    </div>,
    document.body,
  );
}
