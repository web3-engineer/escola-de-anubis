"use client";

import { useEffect } from "react";

/**
 * Fade ao entrar e ao sair da tela: cada peça `data-surge` da landing aparece quando chega e se apaga quando passa.
 * A página nasce toda visível: sem JavaScript, ou com "reduzir movimento", nada some.
 */
export function Surgir() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const pecas = [...document.querySelectorAll<HTMLElement>(".landing [data-surge]")];
    const o = new IntersectionObserver((entradas) => {
      for (const e of entradas) {
        const el = e.target as HTMLElement;
        if (e.isIntersecting) delete el.dataset.fora;
        else el.dataset.fora = e.boundingClientRect.top < window.innerHeight / 2 ? "acima" : "abaixo";
      }
    }, { rootMargin: "-14% 0px -9% 0px" });
    pecas.forEach((p) => o.observe(p));
    return () => {
      o.disconnect();
      pecas.forEach((p) => delete p.dataset.fora);
    };
  }, []);
  return null;
}
