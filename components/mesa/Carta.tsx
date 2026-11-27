"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Circulo } from "@/components/ornamentos/Circulo";
import { Estrela8 } from "@/components/ornamentos/Estrela8";
import type { CartaPublica } from "@/lib/ritual/leitura";
import { romano } from "@/lib/ritual/romano";
import { tituloDaCarta } from "@/lib/ritual/titulo";
import { CartaArte } from "./CartaArte";
import { EncantoMesa } from "./EncantoMesa";

/** Carta de duas faces: a tiragem decide a orientação; o giro é apenas para examinar a imagem. */
export function Carta({ carta, invertida, revelada, onRevelada, entrada = false }: { carta: CartaPublica; invertida: boolean; revelada: boolean; onRevelada?: () => void; entrada?: boolean }) {
  const reduzir = useReducedMotion();
  const [voltas, setVoltas] = useState(0);
  const [inclinacao, setInclinacao] = useState({ x: 0, y: 0 });
  const gesto = useRef<{ id: number; x: number; y: number; rx: number; ry: number } | null>(null);
  const avisou = useRef(false);
  const [arrastando, setArrastando] = useState(false);
  const [concluida, setConcluida] = useState(false);

  useEffect(() => {
    if (reduzir && revelada && !avisou.current) {
      avisou.current = true;
      onRevelada?.();
    }
  }, [reduzir, revelada, onRevelada]);

  function iniciarGesto(e: PointerEvent<HTMLDivElement>) {
    if (!revelada || reduzir || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setArrastando(true);
    gesto.current = { id: e.pointerId, x: e.clientX, y: e.clientY, rx: inclinacao.x, ry: inclinacao.y };
  }
  function moverGesto(e: PointerEvent<HTMLDivElement>) {
    const g = gesto.current;
    if (!g || g.id !== e.pointerId) return;
    setInclinacao({ x: Math.max(-35, Math.min(35, g.rx - (e.clientY - g.y) * 0.35)), y: g.ry + (e.clientX - g.x) * 0.55 });
  }
  function encerrarGesto(e: PointerEvent<HTMLDivElement>) {
    if (gesto.current?.id === e.pointerId) { gesto.current = null; setArrastando(false); }
  }

  const frente = revelada ? 180 + voltas + inclinacao.y : 0;
  const face = "absolute inset-0 overflow-hidden rounded-[10px] border border-ouro/70 bg-carvao [backface-visibility:hidden] [-webkit-backface-visibility:hidden]";

  return (
    <div className="relative flex w-full flex-col items-center gap-4">
      <EncantoMesa fase={revelada ? "revelacao" : "ritual"} />
      <motion.div
        initial={entrada && !reduzir ? { opacity: 0, y: 90, scale: 0.55, rotate: -16 } : false}
        animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
        transition={{ duration: reduzir ? 0 : 0.85, ease: [0.22, 1, 0.36, 1] }}
        className="relative aspect-[2/3] w-full max-w-[260px] [perspective:1200px] drop-shadow-[0_0_22px_rgba(224,169,83,0.28)]"
      >
        <p className="sr-only" aria-live="polite">{revelada ? tituloDaCarta(carta.titulo, invertida) : ""}</p>
        <motion.div
          className={`relative h-full w-full [transform-style:preserve-3d] ${revelada && !reduzir ? "cursor-grab touch-none active:cursor-grabbing" : ""}`}
          initial={false}
          animate={reduzir ? { rotateY: revelada ? 180 + voltas : 0 } : { rotateY: frente, rotateX: inclinacao.x }}
          transition={reduzir ? { duration: 0 } : arrastando ? { duration: 0 } : { type: "spring", stiffness: 75, damping: 17, delay: entrada && revelada && !concluida ? 0.45 : 0 }}
          onPointerDown={iniciarGesto}
          onPointerMove={moverGesto}
          onPointerUp={encerrarGesto}
          onPointerCancel={encerrarGesto}
          onLostPointerCapture={encerrarGesto}
          onAnimationComplete={() => {
            if (revelada && !avisou.current) { avisou.current = true; setConcluida(true); onRevelada?.(); }
          }}
        >
          <div className={`${face} flex items-center justify-center bg-[radial-gradient(ellipse_at_50%_40%,rgb(126_26_23/.6),rgb(11_7_7)_75%)]`}>
            <span aria-hidden className="pointer-events-none absolute inset-2 border border-ouro/20" />
            <Circulo className="absolute inset-[10%] h-[80%] w-[80%] text-ouro/55" />
            <Estrela8 tamanho={44} className="text-ouro/85" />
          </div>
          <div className={`${face} flex flex-col [transform:rotateY(180deg)]`}>
            <span aria-hidden className="pointer-events-none absolute inset-1.5 z-10 border border-ouro/25" />
            <p className="pt-2 text-center font-titulo text-sm tracking-[0.2em] text-ouro">{romano(carta.n)}</p>
            <div className="mx-3 my-2 min-h-0 flex-1 border border-bronze/40">
              <CartaArte carta={carta} className={invertida ? "rotate-180" : ""} />
            </div>
            <p className="px-2 pb-3 text-center font-titulo text-[0.95rem] tracking-[0.08em] text-pergaminho">{carta.titulo}</p>
          </div>
        </motion.div>
      </motion.div>
      {revelada && (
        <div className="flex flex-col items-center gap-2 text-center">
          <button type="button" onClick={() => setVoltas((v) => v + 180)} className="rounded-full border border-ouro/40 px-5 py-2 text-sm text-ouro transition-colors hover:bg-ouro/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ouro">
            Virar carta
          </button>
          {!reduzir && <p className="text-xs text-cinza">Arraste a carta para olhar de outros ângulos.</p>}
        </div>
      )}
    </div>
  );
}
