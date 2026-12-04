"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { contarLetras } from "@/lib/tracos/contar";
import { figura, type NomeFigura } from "@/lib/tracos/figuras";

/**
 * Traços místicos do rito: cada letra escrita nos campos de dentro acende o próximo traço de uma figura de geometria
 * sagrada, grande e fraca atrás do formulário. Quando o formulário fica válido, a figura se completa, brilha e gira
 * devagar. É só uma camada visual (aria-hidden, sem eventos de ponteiro): campos, validação e envio não mudam.
 */
export function Tracos({ figura: nome, simples = false, children }: { figura: NomeFigura; simples?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const { tracos, tamanho } = useMemo(() => figura(nome, simples), [nome, simples]);
  const [letras, setLetras] = useState(0);
  const [fechada, setFechada] = useState(false);
  const [pulso, setPulso] = useState(0);
  const reduzir = useReducedMotion() ?? false;

  useEffect(() => {
    const raiz = ref.current;
    if (!raiz) return;
    let anterior = 0;
    const recontar = () => {
      const n = contarLetras(raiz);
      const form = raiz.querySelector("form");
      setLetras(n);
      setFechada(Boolean(form && n > 0 && form.checkValidity()));
      // Letras além dos traços da figura: a cor pulsa em vez de desenhar.
      if (n > anterior && n > tracos.length) setPulso((p) => p + 1);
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

  const acesos = fechada ? tracos.length : Math.min(letras, tracos.length);
  const centro = tamanho / 2;
  const desenho = (copia: boolean) =>
    tracos.map((d, i) => {
      const aceso = i < acesos;
      return (
        <motion.path
          key={i}
          d={d}
          data-aceso={aceso ? "1" : "0"}
          initial={false}
          // Só o comprimento anima pelo motion; a visibilidade é CSS (`data-aceso`), que não fica presa na hidratação.
          animate={{ pathLength: aceso ? 1 : 0 }}
          transition={reduzir ? { duration: 0 } : { duration: fechada && !copia ? 0.9 : 0.55, ease: [0.22, 1, 0.36, 1], delay: fechada && i >= letras ? (i - letras) * 0.012 : 0 }}
        />
      );
    });

  return (
    <div ref={ref} className="relative" data-fechada={fechada ? "1" : "0"}>
      <svg
        viewBox={`0 0 ${tamanho} ${tamanho}`}
        aria-hidden
        focusable="false"
        className={`tracos pointer-events-none absolute -z-10 top-1/2 left-1/2 aspect-square w-[min(54rem,100vw)] -translate-x-1/2 -translate-y-1/2 text-ouro ${reduzir ? "" : "tracos-vivos"} ${fechada ? "tracos-fechada" : ""}`}
      >
        <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          {/* Cópia girada e mais fraca: o moiré. */}
          <g className="tracos-giro-inverso" style={{ transformOrigin: `${centro}px ${centro}px` }} opacity={0.4} strokeWidth={0.7}>
            <g transform={`rotate(7.5 ${centro} ${centro})`}>{desenho(true)}</g>
          </g>
          <g key={pulso} className={`tracos-giro ${pulso > 0 && !reduzir ? "tracos-pulso" : ""}`} style={{ transformOrigin: `${centro}px ${centro}px` }} strokeWidth={1.15}>
            {desenho(false)}
          </g>
        </g>
      </svg>
      <div className="relative">{children}</div>
    </div>
  );
}
