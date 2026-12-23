"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePalco } from "@/components/rito/usePalco";
import type { CeuDeAgora } from "@/lib/ceu/agora";
import { abrirMundo, fecharMundo } from "@/lib/rito/portal";

/** Segundos do segundo ato (ver FINAL em viagem.ts) e o ritmo do primeiro: o filme inteiro fica perto de doze. */
const ATO_2 = 7;
const RITMO = 1.55;
const GARANTIA = 25_000;

/**
 * Dois atos, quase sem palavras: o céu sobre a pessoa neste minuto; e, visto de fora, o anel dos signos com as marcas dela
 * em ouro e, em volta, onde o Sol, a Lua e os planetas estão agora.
 */
export function FilmeDeAgora({ dados, aoSair }: { dados: CeuDeAgora; aoSair: () => void }) {
  const cena = useRef<HTMLDivElement>(null);
  const [fundo1, tracos1, fundo2, tracos2] = [useRef<HTMLCanvasElement>(null), useRef<HTMLCanvasElement>(null), useRef<HTMLCanvasElement>(null), useRef<HTMLCanvasElement>(null)];
  const titulo = useRef<HTMLParagraphElement>(null);
  const [parou, setParou] = useState(false);
  const [ato, setAto] = useState<1 | 2>(1);
  const [saindo, setSaindo] = useState(false);
  const sair = useRef(aoSair);
  useEffect(() => {
    sair.current = aoSair;
  });
  usePalco(!saindo, cena);

  useLayoutEffect(() => {
    if (!saindo) return void abrirMundo(cena.current!);
    return fecharMundo(cena.current!, () => null, () => sair.current());
  }, [saindo]);

  useEffect(() => {
    let vivo = true;
    let parar = () => {};
    const seguir = () => vivo && setAto(2);
    import("@/lib/ceu/cena")
      .then(({ iniciarCeu }) => {
        if (vivo) parar = iniciarCeu({ fundo: fundo1.current!, tracos: tracos1.current!, momento: dados.momento, fonte: getComputedStyle(titulo.current!).fontFamily, ritmo: RITMO, atraso: 0.5, aoParar: () => vivo && setParou(true), aoFim: seguir });
      })
      .catch(() => vivo && setSaindo(true));
    const garantia = setTimeout(() => vivo && setSaindo(true), GARANTIA);
    return () => {
      vivo = false;
      clearTimeout(garantia);
      parar();
    };
  }, [dados, fundo1, tracos1]);

  useEffect(() => {
    if (ato !== 2) return;
    let vivo = true;
    let voo: { parar: () => void } | undefined;
    import("@/lib/ceu/viagem")
      .then(({ iniciarViagem }) => {
        if (vivo) voo = iniciarViagem({ fundo: fundo2.current!, tracos: tracos2.current!, viagem: dados.viagem, final: ATO_2, aoPousar: () => {}, aoFim: () => vivo && setSaindo(true) });
      })
      .catch(() => vivo && setSaindo(true));
    return () => {
      vivo = false;
      voo?.parar();
    };
  }, [ato, dados, fundo2, tracos2]);

  const { data, hora } = dados.momento;
  const dia = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${data}T00:00:00Z`));
  return createPortal(
    <div ref={cena} tabIndex={-1} role="dialog" aria-modal="true" aria-label="O céu de agora" data-saindo={saindo} className="ceu-cena fixed inset-0 z-[100] overflow-hidden">
      <canvas ref={fundo1} aria-hidden className="absolute inset-0 h-full w-full" />
      <canvas ref={tracos1} aria-hidden className="absolute inset-0 h-full w-full" />
      <div className="ceu-legenda absolute inset-x-6 bottom-[max(4.75rem,11dvh)] text-center" data-parou={parou && ato === 1}>
        <p ref={titulo} className="font-titulo text-[1.5rem] leading-tight tracking-[0.04em] text-balance">O céu agora</p>
        <p className="mt-2 font-leitura text-[1.25rem] italic">{dia}, {hora}{dados.dia ? ", por trás da luz do dia" : ""}</p>
      </div>
      {ato === 2 && (
        <div className="ceu-ato absolute inset-0 bg-[#05020d]">
          <canvas ref={fundo2} aria-hidden className="absolute inset-0 h-full w-full" />
          <canvas ref={tracos2} aria-hidden className="absolute inset-0 h-full w-full" />
          <p className="selo-eis brota absolute inset-x-6 bottom-[max(4.75rem,11dvh)] text-center font-titulo text-[1.5rem] leading-tight tracking-[0.04em] text-balance" style={{ "--vez": "3.2s" } as React.CSSProperties}>Você, no céu de hoje</p>
        </div>
      )}
    </div>,
    document.body,
  );
}
