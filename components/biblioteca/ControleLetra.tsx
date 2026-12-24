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

/** A pequeno / A grande do leitor: 5 tamanhos, lembrados no aparelho. */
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
  const botao = "flex h-full w-11 items-center justify-center font-titulo leading-none font-semibold transition-colors hover:bg-ouro/15 disabled:opacity-35";
  return (
    <div className="pilula-leitura divide-x divide-ouro/30" role="group" aria-label="Tamanho da letra">
      <button type="button" className={`${botao} text-[0.85rem]`} onClick={() => mudar(-1)} disabled={nivel === 0} aria-label="Diminuir a letra">A</button>
      <button type="button" className={`${botao} text-[1.3rem]`} onClick={() => mudar(1)} disabled={nivel === TAMANHOS_LETRA.length - 1} aria-label="Aumentar a letra">A</button>
    </div>
  );
}
