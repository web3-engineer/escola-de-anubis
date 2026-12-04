"use client";

import { motion } from "motion/react";
import { memo, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { contarLetras } from "@/lib/tracos/contar";
import { figura, type NomeFigura } from "@/lib/tracos/figuras";

const CONSULTA_MENOS_MOVIMENTO = "(prefers-reduced-motion: reduce)";
const consultar = () => (typeof window.matchMedia === "function" ? window.matchMedia(CONSULTA_MENOS_MOVIMENTO) : null);
function assinarMenosMovimento(avisar: () => void) {
  const m = consultar();
  if (!m) return () => {};
  m.addEventListener("change", avisar);
  return () => m.removeEventListener("change", avisar);
}
/** Falso no servidor e na hidratação; depois segue a preferência do sistema (sem diferença de HTML). */
const useMenosMovimento = () =>
  useSyncExternalStore(assinarMenosMovimento, () => consultar()?.matches ?? false, () => false);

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
 * Traços místicos do rito: cada letra escrita nos campos de dentro acende o próximo traço de uma figura de geometria
 * sagrada, grande e fraca atrás do formulário. Quando o formulário fica válido, a figura se completa, brilha e gira
 * devagar. É só uma camada visual (aria-hidden, sem eventos de ponteiro): campos, validação e envio não mudam.
 */
export function Tracos({ figura: nome, simples = false, children }: { figura: NomeFigura; simples?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const pulsar = useRef<SVGGElement>(null);
  const { tracos, tamanho } = useMemo(() => figura(nome, simples), [nome, simples]);
  // Só o que muda o desenho vira estado: letras além do total não re-renderizam nada.
  const [acesos, setAcesos] = useState(0);
  const [fechada, setFechada] = useState(false);
  const menosMovimento = useMenosMovimento();

  useEffect(() => {
    const raiz = ref.current;
    if (!raiz) return;
    let anterior: number | null = null;
    const recontar = () => {
      const n = contarLetras(raiz);
      const form = raiz.querySelector("form");
      setAcesos(Math.min(n, tracos.length));
      setFechada(Boolean(form && n > 0 && form.checkValidity()));
      // Letras além dos traços da figura: a cor pulsa (reinicia a animação sem remontar nada).
      if (anterior !== null && n > anterior && n > tracos.length && pulsar.current) {
        const g = pulsar.current;
        g.classList.remove("tracos-pulso");
        void g.getBoundingClientRect();
        g.classList.add("tracos-pulso");
      }
      anterior = n;
    };
    // Conta o que já veio preenchido (setTimeout: requestAnimationFrame não roda com a aba em segundo plano).
    const inicio = setTimeout(recontar, 0);
    raiz.addEventListener("input", recontar);
    raiz.addEventListener("change", recontar);
    // Abas e etapas que trocam os campos (ex.: Recuperar) recontam sozinhas.
    const observador = new MutationObserver(recontar);
    observador.observe(raiz, { childList: true, subtree: true });
    return () => {
      clearTimeout(inicio);
      raiz.removeEventListener("input", recontar);
      raiz.removeEventListener("change", recontar);
      observador.disconnect();
    };
  }, [tracos.length]);

  const desenhados = fechada ? tracos.length : acesos;
  const centro = tamanho / 2;
  const origem = { transformOrigin: `${centro}px ${centro}px` };
  const desenho = (copia: boolean) =>
    tracos.map((d, i) => (
      <Traco
        key={i}
        d={d}
        aceso={i < desenhados}
        duracao={menosMovimento ? 0 : fechada && !copia ? 0.9 : 0.55}
        atraso={!menosMovimento && fechada && i >= acesos ? (i - acesos) * 0.012 : 0}
      />
    ));

  return (
    <div ref={ref} className="relative" data-fechada={fechada ? "1" : "0"}>
      <svg
        viewBox={`0 0 ${tamanho} ${tamanho}`}
        aria-hidden
        focusable="false"
        data-ativa={desenhados > 0 ? "1" : "0"}
        data-fechada={fechada ? "1" : "0"}
        className="tracos pointer-events-none absolute -z-10 top-1/2 left-1/2 aspect-square w-[min(54rem,100vw)] -translate-x-1/2 -translate-y-1/2 text-ouro"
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
      <div className="relative">{children}</div>
    </div>
  );
}
