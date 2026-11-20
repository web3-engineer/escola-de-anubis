"use client";

import { motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef } from "react";
import { Circulo } from "@/components/ornamentos/Circulo";
import { Estrela8 } from "@/components/ornamentos/Estrela8";
import type { CartaPublica } from "@/lib/ritual/leitura";
import { romano } from "@/lib/ritual/romano";
import { tituloDaCarta } from "@/lib/ritual/titulo";
import { CartaArte } from "./CartaArte";

type PermissaoGiro = { requestPermission?: () => Promise<"granted" | "denied"> };

/**
 * A carta: de costas até ser `revelada`, quando gira em 3D. O brilho dourado acompanha o ponteiro e,
 * no celular, o giroscópio (no iPhone o acesso só é pedido num toque). Moldura, numeral e nome são desenhados
 * aqui; só a imagem central vem de CartaArte. Com "reduzir movimento", troca o giro por um fade e some o brilho.
 */
export function Carta({ carta, invertida, revelada, onRevelada }: { carta: CartaPublica; invertida: boolean; revelada: boolean; onRevelada?: () => void }) {
  const reduzir = useReducedMotion();
  const raiz = useRef<HTMLDivElement>(null);
  const desligarGiro = useRef<(() => void) | null>(null);

  const brilho = useCallback((xPct: number, yPct: number) => {
    raiz.current?.style.setProperty("--mx", `${xPct}%`);
    raiz.current?.style.setProperty("--my", `${yPct}%`);
  }, []);

  const ligarGiro = useCallback(() => {
    if (desligarGiro.current) return;
    const ouvir = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return;
      brilho(50 + Math.max(-30, Math.min(30, e.gamma)) * 1.2, 40 + Math.max(-30, Math.min(30, e.beta - 40)) * 1.2);
    };
    window.addEventListener("deviceorientation", ouvir);
    desligarGiro.current = () => window.removeEventListener("deviceorientation", ouvir);
  }, [brilho]);

  useEffect(() => {
    if (reduzir || !revelada || typeof window === "undefined" || !("DeviceOrientationEvent" in window)) return;
    const D = window.DeviceOrientationEvent as unknown as PermissaoGiro;
    if (typeof D.requestPermission !== "function") ligarGiro(); // iOS pede permissão por gesto (veja onPointerDown)
    return () => {
      desligarGiro.current?.();
      desligarGiro.current = null;
    };
  }, [reduzir, revelada, ligarGiro]);

  useEffect(() => {
    if (reduzir && revelada) onRevelada?.();
  }, [reduzir, revelada, onRevelada]);

  async function aoTocar() {
    if (reduzir || !revelada || desligarGiro.current) return;
    const D = (typeof window !== "undefined" ? window.DeviceOrientationEvent : undefined) as unknown as PermissaoGiro | undefined;
    if (D && typeof D.requestPermission === "function" && (await D.requestPermission().catch(() => "denied")) === "granted") ligarGiro();
  }

  const titulo = tituloDaCarta(carta.titulo, invertida);
  const face = "absolute inset-0 [backface-visibility:hidden] overflow-hidden border border-ouro/70 bg-carvao";

  return (
    <div
      ref={raiz}
      onPointerMove={(e) => {
        if (reduzir || !revelada) return;
        const r = e.currentTarget.getBoundingClientRect();
        brilho(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100);
      }}
      onPointerDown={aoTocar}
      className="relative mx-auto aspect-[2/3] w-full max-w-[260px] [perspective:1200px]"
    >
      <p className="sr-only" aria-live="polite">
        {revelada ? titulo : ""}
      </p>
      <motion.div
        className="relative h-full w-full [transform-style:preserve-3d]"
        initial={false}
        animate={reduzir ? undefined : { rotateY: revelada ? 180 : 0 }}
        transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
        onAnimationComplete={() => {
          if (!reduzir && revelada) onRevelada?.();
        }}
      >
        {/* verso */}
        <div
          className={`${face} flex items-center justify-center bg-[radial-gradient(ellipse_at_50%_40%,rgb(126_26_23/.6),rgb(11_7_7)_75%)]`}
          style={reduzir ? { opacity: revelada ? 0 : 1, transition: "opacity .6s" } : undefined}
        >
          <span aria-hidden className="pointer-events-none absolute inset-2 border border-ouro/20" />
          <Circulo className="absolute inset-[10%] h-[80%] w-[80%] text-ouro/55" />
          <Estrela8 tamanho={44} className="text-ouro/85" />
        </div>

        {/* frente */}
        <div
          className={`${face} flex flex-col ${reduzir ? "" : "[transform:rotateY(180deg)]"}`}
          style={reduzir ? { opacity: revelada ? 1 : 0, transition: "opacity .6s" } : undefined}
        >
          <span aria-hidden className="pointer-events-none absolute inset-1.5 z-10 border border-ouro/25" />
          <p className="pt-2 text-center font-titulo text-sm tracking-[0.2em] text-ouro">{romano(carta.n)}</p>
          <div className="mx-3 my-2 min-h-0 flex-1 border border-bronze/40">
            <CartaArte carta={carta} className={invertida ? "rotate-180" : ""} />
          </div>
          <p className="px-2 pb-3 text-center font-titulo text-[0.95rem] tracking-[0.08em] text-pergaminho">{carta.titulo}</p>
          {!reduzir && (
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0 z-20 mix-blend-screen"
              style={{ background: "radial-gradient(circle at var(--mx, 50%) var(--my, 30%), rgb(255 230 170 / .32), transparent 55%)" }}
            />
          )}
        </div>
      </motion.div>
    </div>
  );
}
