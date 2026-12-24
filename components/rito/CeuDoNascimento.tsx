"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePalco } from "@/components/rito/usePalco";
import type { CeuEmCena } from "@/lib/ceu/palco";
import { abrirMundo, fecharMundo } from "@/lib/rito/portal";
import { soarEnergia } from "@/lib/som/energia";

const GARANTIA = 30_000;

/** A data por extenso, como numa dedicatória. */
export function legendaDoCeu(data: string, hora: string | null) {
  const dia = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${data}T00:00:00Z`));
  return hora ? `${dia}, às ${hora}` : `A noite de ${dia}`;
}

/** O céu do nascimento em tela cheia: chega pelo portal, a noite gira, para naquele minuto e as constelações se desenham. */
export function CeuDoNascimento({ ceu, chegou, aoSair }: { ceu: CeuEmCena; chegou: boolean; aoSair: () => void }) {
  const cena = useRef<HTMLDivElement>(null);
  const fundo = useRef<HTMLCanvasElement>(null);
  const tracos = useRef<HTMLCanvasElement>(null);
  const titulo = useRef<HTMLParagraphElement>(null);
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
        parar = iniciarCeu({ fundo: fundo.current!, tracos: tracos.current!, momento, fonte, aoParar: () => vivo && setParou(true), aoFim: fim, soar: soarEnergia });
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

  // Aconteça o que acontecer com o desenho, ninguém fica preso aqui.
  useEffect(() => {
    const t = setTimeout(() => setVisto(true), GARANTIA);
    return () => clearTimeout(t);
  }, []);

  usePalco(!saindo, cena);
  useLayoutEffect(() => {
    if (!saindo) return void abrirMundo(cena.current!);
    return fecharMundo(cena.current!, () => document.querySelector<HTMLElement>("main .rito-cartao"), aoSair);
  }, [saindo, aoSair]);

  return createPortal(
    <div ref={cena} tabIndex={-1} role="dialog" aria-modal="true" aria-label="O céu do seu nascimento" data-saindo={saindo} className="ceu-cena fixed inset-0 z-[100] overflow-hidden">
      <canvas ref={fundo} aria-hidden className="absolute inset-0 h-full w-full" />
      <canvas ref={tracos} aria-hidden className="absolute inset-0 h-full w-full" />
      <div className="ceu-legenda absolute inset-x-6 bottom-[max(4.75rem,11dvh)] text-center" data-parou={parou}>
        <p ref={titulo} className="font-titulo text-[1.5rem] leading-tight tracking-[0.04em] text-balance">O céu de {cidade}</p>
        <p className="mt-2 font-leitura text-[1.25rem] italic">{legendaDoCeu(momento.data, momento.hora)}</p>
      </div>
    </div>,
    document.body,
  );
}
