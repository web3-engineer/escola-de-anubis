"use client";

import { useEffect, useState } from "react";
import { gravarNivelLetra, lerNivelLetra, TAMANHOS_LETRA } from "@/lib/biblioteca/preferencias";

/** A− / A+ do leitor: 5 tamanhos, lembrados no aparelho. */
export function ControleLetra() {
  const [nivel, setNivel] = useState<number | null>(null);
  useEffect(() => setNivel(lerNivelLetra()), []);
  const mudar = (d: number) => {
    const n = Math.min(TAMANHOS_LETRA.length - 1, Math.max(0, (nivel ?? lerNivelLetra()) + d));
    setNivel(n);
    gravarNivelLetra(n);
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
