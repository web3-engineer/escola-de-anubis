"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { IconeVolume } from "@/components/biblioteca/icones";
import { IconeTerra } from "@/components/nav/icones";
import { alternarTerra, mudarVolume, useTocador } from "@/lib/ressonancia/tocador";

/** Quanto tempo o dedo fica parado para o toque virar "segurar". */
const SEGURAR = 320;

/**
 * O ícone da Terra: um toque liga ou pausa; segurado, abre o volume. O mesmo dedo desce (ou sobe) até a bolinha e a leva junto,
 * então o som nunca pula para onde o dedo por acaso passou. No teclado, as setas para cima e para baixo.
 */
export function TerraComVolume({ lado, rotulo, ligado, lugar = "relative", className = "" }: { lado: "acima" | "abaixo"; rotulo: string; ligado?: boolean; lugar?: string; className?: string }) {
  const { tocando, volume, passo } = useTocador();
  const [aberto, setAberto] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  const coluna = useRef<HTMLDivElement>(null);
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);
  const gesto = useRef({ segurou: false, pegou: false, antes: null as number | null });

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: Event) => !caixa.current?.contains(e.target as Node) && setAberto(false);
    const tecla = (e: globalThis.KeyboardEvent) => e.key === "Escape" && setAberto(false);
    document.addEventListener("pointerdown", fora);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("pointerdown", fora);
      document.removeEventListener("keydown", tecla);
    };
  }, [aberto]);
  useEffect(() => () => clearTimeout(espera.current), []);

  const valorEm = (y: number) => {
    const r = coluna.current!.getBoundingClientRect();
    return Math.min(100, Math.max(0, ((r.bottom - y) / r.height) * 100));
  };
  function desceu() {
    clearTimeout(espera.current);
    gesto.current = { segurou: false, pegou: false, antes: null };
    espera.current = setTimeout(() => {
      gesto.current.segurou = true;
      setAberto(true);
    }, SEGURAR);
  }
  function andou(e: PointerEvent) {
    const g = gesto.current;
    if (!g.segurou || !coluna.current) return;
    const v = valorEm(e.clientY);
    // O dedo só passa a mandar quando encontra a bolinha.
    g.pegou ||= Math.abs(v - volume) < 7 || (g.antes !== null && (g.antes - volume) * (v - volume) < 0);
    g.antes = v;
    if (g.pegou) mudarVolume(v);
  }
  function soltou() {
    clearTimeout(espera.current);
    if (gesto.current.pegou) espera.current = setTimeout(() => setAberto(false), 900);
  }
  const passos: Record<string, number> = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 };
  function tecla(e: KeyboardEvent) {
    const d = passos[e.key];
    if (!d) return;
    e.preventDefault();
    setAberto(true);
    mudarVolume(volume + d * passo);
  }

  return (
    <div ref={caixa} className={lugar} onKeyDown={tecla}>
      <button
        type="button"
        onClick={() => {
          if (gesto.current.segurou) gesto.current.segurou = false;
          else alternarTerra();
        }}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          desceu();
        }}
        onPointerMove={andou}
        onPointerUp={soltou}
        onPointerCancel={() => {
          soltou();
          gesto.current.segurou = false;
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          setAberto(true);
        }}
        aria-pressed={ligado}
        aria-label={rotulo}
        title={`${rotulo}. Segure para mudar o volume`}
        data-tocando={tocando}
        className={`terra-botao flex items-center justify-center text-ouro ${className}`}
      >
        <IconeTerra tamanho={22} />
      </button>
      {aberto && (
        <div className="terra-volume" data-lado={lado}>
          <div
            ref={coluna}
            role="slider"
            tabIndex={0}
            aria-label="Volume da música da Terra"
            aria-orientation="vertical"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={volume}
            aria-valuetext={`${volume}%`}
            className="terra-coluna"
            style={{ "--p": `${volume}%` } as CSSProperties}
            onPointerDown={(e) => {
              clearTimeout(espera.current);
              e.currentTarget.setPointerCapture(e.pointerId);
              mudarVolume(valorEm(e.clientY));
            }}
            onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && mudarVolume(valorEm(e.clientY))}
          >
            <i aria-hidden />
          </div>
          <p aria-hidden className="mt-3 text-center text-[0.8rem] leading-none text-cinza tabular-nums">{volume}%</p>
        </div>
      )}
    </div>
  );
}

/** O mesmo volume, deitado, no tocador da página. */
export function VolumeNaPagina() {
  const { volume, passo } = useTocador();
  return (
    <div className="mx-auto mt-1 flex max-w-[15rem] items-center gap-3 text-cinza">
      <IconeVolume mudo={volume === 0} />
      <input type="range" min={0} max={100} step={passo} value={volume} onChange={(e) => mudarVolume(Number(e.target.value))} aria-label="Volume da música" aria-valuetext={`${volume}%`} className="terra-trilho min-w-0 flex-1" style={{ "--p": `${volume}%` } as CSSProperties} />
      <span className="w-10 text-right text-[0.9rem] tabular-nums">{volume}%</span>
    </div>
  );
}
