"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { FiguraTracos } from "@/components/rito/FiguraTracos";
import { contarLetras } from "@/lib/tracos/contar";
import { figura, type NomeFigura } from "@/lib/tracos/figuras";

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
  const [letras, setLetras] = useState(0);
  const [fechada, setFechada] = useState(false);

  useEffect(() => {
    const raiz = ref.current;
    if (!raiz) return;
    let anterior: number | null = null;
    const recontar = () => {
      const n = contarLetras(raiz);
      const form = raiz.querySelector("form");
      setLetras(Math.min(n, tracos.length));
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

  const acesos = useMemo(() => tracos.map((_, i) => fechada || i < letras), [tracos, fechada, letras]);
  const atraso = fechada ? (i: number) => (i >= letras ? (i - letras) * 0.012 : 0) : undefined;

  return (
    <div ref={ref} className="relative" data-fechada={fechada ? "1" : "0"}>
      <FiguraTracos tracos={tracos} acesos={acesos} fechada={fechada} tamanho={tamanho} atraso={atraso} pulsar={pulsar} />
      <div className="relative">{children}</div>
    </div>
  );
}
