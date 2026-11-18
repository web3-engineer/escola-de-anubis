"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";
import { gravarNivelLetra, lerNivelLetra, TAMANHOS_LETRA } from "@/lib/biblioteca/preferencias";

const EVENTO = "anubis:letra";
const assinar = (f: () => void) => {
  window.addEventListener(EVENTO, f);
  window.addEventListener("storage", f);
  return () => {
    window.removeEventListener(EVENTO, f);
    window.removeEventListener("storage", f);
  };
};

/** A− / A+ do leitor: 5 tamanhos, lembrados no aparelho. */
export function ControleLetra() {
  const nivel = useSyncExternalStore(assinar, lerNivelLetra, () => null);
  // Navegação dentro do app não roda o roteiro inline: aplica o tamanho guardado ao montar (antes da pintura).
  useLayoutEffect(() => {
    document.documentElement.style.setProperty("--letra", `${TAMANHOS_LETRA[lerNivelLetra()]}px`);
  }, []);
  const mudar = (d: number) => {
    const n = Math.min(TAMANHOS_LETRA.length - 1, Math.max(0, (nivel ?? lerNivelLetra()) + d));
    gravarNivelLetra(n);
    window.dispatchEvent(new Event(EVENTO));
    document.documentElement.style.setProperty("--letra", `${TAMANHOS_LETRA[n]}px`);
  };
  const botao = "h-9 w-11 border border-bronze/50 bg-noite/80 font-titulo text-ouro transition-colors hover:border-ouro disabled:opacity-35";
  return (
    <div className="flex gap-1" role="group" aria-label="Tamanho da letra">
      <button type="button" className={`${botao} text-[0.8rem]`} onClick={() => mudar(-1)} disabled={nivel === 0} aria-label="Diminuir a letra">A−</button>
      <button type="button" className={`${botao} text-[1.05rem]`} onClick={() => mudar(1)} disabled={nivel === TAMANHOS_LETRA.length - 1} aria-label="Aumentar a letra">A+</button>
    </div>
  );
}
