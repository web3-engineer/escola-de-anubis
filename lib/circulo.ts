"use client";

import { useLayoutEffect, type RefObject } from "react";

/** Páginas que abrem com o grande círculo no topo. */
const COM_CIRCULO = /^\/(templo|oraculo|oraculo\/perguntar)$/;
/** Quanto o retrato espera, no máximo, pela página que chega. */
const ESPERA = 2500;

/**
 * O Templo e o Oráculo têm o mesmo círculo, no mesmo lugar. Ao passar de um para o outro, um retrato do círculo que sai
 * fica parado na tela enquanto as páginas trocam, e se dissolve sobre o que chega: a forma não pisca, só muda de luz.
 */
export function useCirculo(tela: RefObject<HTMLCanvasElement | null>) {
  useLayoutEffect(() => {
    const canvas = tela.current;
    const de = window.location.pathname;
    return () => {
      const q = canvas?.getBoundingClientRect();
      // Pequeno (no meio de uma conversa) ou fora da vista, não há o que levar.
      if (!canvas || !q || q.width < 200 || q.bottom < q.height / 2 || q.top > innerHeight - q.height / 2) return;
      const retrato = document.createElement("canvas");
      retrato.width = retrato.height = canvas.width;
      const c = retrato.getContext("2d");
      if (!c) return;
      c.drawImage(canvas, 0, 0);
      requestAnimationFrame(() => {
        const para = window.location.pathname;
        if (para !== de && COM_CIRCULO.test(para)) passar(retrato, q, canvas);
      });
    };
  }, [tela]);
}

function passar(retrato: HTMLCanvasElement, q: DOMRect, velho: HTMLCanvasElement) {
  retrato.className = "circulo-de-passagem";
  retrato.setAttribute("aria-hidden", "true");
  Object.assign(retrato.style, { left: `${q.left}px`, top: `${q.top}px`, width: `${q.width}px`, height: `${q.height}px` });
  document.querySelectorAll(".circulo-de-passagem").forEach((e) => e.remove());
  document.body.append(retrato);
  const inicio = performance.now();
  requestAnimationFrame(function olhar() {
    const novo = [...document.querySelectorAll<HTMLElement>(".ceu-medalhao")].find((e) => !e.contains(velho));
    if (!novo && performance.now() - inicio < ESPERA) return void requestAnimationFrame(olhar);
    const n = novo?.getBoundingClientRect();
    if (n) retrato.style.transform = `translate(${n.left - q.left}px, ${n.top - q.top}px) scale(${n.width / q.width})`;
    retrato.style.opacity = "0";
    setTimeout(() => retrato.remove(), 1200);
  });
}
