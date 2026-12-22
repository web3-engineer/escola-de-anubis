"use client";

import { motion } from "motion/react";
import { memo, useSyncExternalStore, type Ref } from "react";

const CONSULTA_MENOS_MOVIMENTO = "(prefers-reduced-motion: reduce)";
const consultar = () => (typeof window.matchMedia === "function" ? window.matchMedia(CONSULTA_MENOS_MOVIMENTO) : null);
function assinarMenosMovimento(avisar: () => void) {
  const m = consultar();
  if (!m) return () => {};
  m.addEventListener("change", avisar);
  return () => m.removeEventListener("change", avisar);
}
/** Falso no servidor e na hidratação; depois segue a preferência do sistema (sem diferença de HTML). */
export const useMenosMovimento = () => useSyncExternalStore(assinarMenosMovimento, () => consultar()?.matches ?? false, () => false);

const EASE = [0.22, 1, 0.36, 1] as const;

/** Um traço: só re-renderiza quando muda se está aceso (ou o ritmo do fechamento). */
const Traco = memo(function Traco({ d, aceso, duracao, atraso }: { d: string; aceso: boolean; duracao: number; atraso: number }) {
  return (
    <motion.path
      d={d}
      data-aceso={aceso ? "1" : "0"}
      initial={false}
      // Só o comprimento anima pelo motion; a visibilidade é CSS (`data-aceso`), que não fica presa na hidratação.
      animate={{ pathLength: aceso ? 1 : 0 }}
      transition={{ duration: duracao, ease: EASE, delay: atraso }}
    />
  );
});

/**
 * A figura dos traços místicos do rito: SVG grande e fraco atrás do formulário (à frente e transparente no celular,
 * ver `.tracos` em globals.css), com a cópia girada do moiré. Quem usa diz quais traços estão acesos e se está fechada.
 */
export function FiguraTracos({
  tracos,
  acesos,
  fechada,
  tamanho,
  atraso,
  pulsar,
  solta = false,
}: {
  tracos: string[];
  acesos: boolean[];
  fechada: boolean;
  tamanho: number;
  /** Atraso de cada traço ao fechar (os que faltavam se desenham em sequência). */
  atraso?: (i: number) => number;
  /** Grupo que recebe a classe `tracos-pulso` para um brilho curto. */
  pulsar?: Ref<SVGGElement>;
  /** Ocupa o próprio espaço na página, em vez de ficar atrás do formulário (o céu da revelação). */
  solta?: boolean;
}) {
  const menosMovimento = useMenosMovimento();
  const centro = tamanho / 2;
  const origem = { transformOrigin: `${centro}px ${centro}px` };
  const desenho = (copia: boolean) =>
    tracos.map((d, i) => (
      <Traco
        key={i}
        d={d}
        aceso={acesos[i] ?? false}
        duracao={menosMovimento ? 0 : fechada && !copia ? 0.9 : 0.55}
        atraso={menosMovimento || !atraso ? 0 : atraso(i)}
      />
    ));

  return (
    <svg
      viewBox={`0 0 ${tamanho} ${tamanho}`}
      aria-hidden
      focusable="false"
      data-ativa={acesos.some(Boolean) ? "1" : "0"}
      data-fechada={fechada ? "1" : "0"}
      className={`tracos pointer-events-none aspect-square text-ouro ${
        solta ? "tracos-solta mx-auto block w-[min(22rem,72vw,34dvh)]" : "absolute top-1/2 left-1/2 -z-10 w-[min(54rem,100vw)] -translate-x-1/2 -translate-y-1/2"
      }`}
    >
      <g ref={pulsar} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* Cópia girada e mais fraca: o moiré. */}
        <g className="tracos-giro-inverso" style={origem} opacity={0.4} strokeWidth={0.7}>
          <g transform={`rotate(7.5 ${centro} ${centro})`}>{desenho(true)}</g>
        </g>
        <g className="tracos-giro" style={origem} strokeWidth={1.15}>
          {desenho(false)}
        </g>
      </g>
    </svg>
  );
}
