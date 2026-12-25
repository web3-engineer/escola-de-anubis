"use client";

import { useEffect } from "react";

/** Quanto o dedo precisa andar para o canto sumir ou voltar. */
const PASSO = 24;

/** Nada na tela: ao descer a página, os botões do canto de cima saem da frente do texto; ao subir um pouco, voltam (html[data-descendo]). */
export function CantoRecolhe() {
  useEffect(() => {
    const raiz = document.documentElement;
    let de = window.scrollY;
    const rolou = () => {
      const y = Math.max(0, window.scrollY);
      if (y < 80) delete raiz.dataset.descendo;
      else if (Math.abs(y - de) < PASSO) return;
      else if (y > de) raiz.dataset.descendo = "";
      else delete raiz.dataset.descendo;
      de = y;
    };
    window.addEventListener("scroll", rolou, { passive: true });
    return () => {
      window.removeEventListener("scroll", rolou);
      delete raiz.dataset.descendo;
    };
  }, []);
  return null;
}
