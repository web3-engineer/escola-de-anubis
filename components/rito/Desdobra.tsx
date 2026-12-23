"use client";

import type { ReactNode } from "react";

/** Um trecho que se abre e empurra o resto com calma. Fechado, ninguém o alcança: nem o teclado, nem o leitor de tela. */
export function Desdobra({ aberto, children }: { aberto: boolean; children: ReactNode }) {
  return (
    <div className="desdobra" data-aberto={aberto} inert={!aberto}>
      <div>{children}</div>
    </div>
  );
}
