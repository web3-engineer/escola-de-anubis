"use client";

import { useState } from "react";
import { FilmeDeAgora } from "@/components/ceu/FilmeDeAgora";
import type { CeuDeAgora } from "@/lib/ceu/agora";

/** Só para /dev/selo?tela=agora: repete o filme a cada toque. */
export function PreviaDeAgora({ dados }: { dados: CeuDeAgora }) {
  const [no, setNo] = useState(false);
  return (
    <main className="relative z-10 flex min-h-dvh items-center justify-center">
      <button type="button" className="ceu-botao" onClick={() => setNo(true)}>Ver o céu de agora</button>
      {no && <FilmeDeAgora dados={dados} aoSair={() => setNo(false)} />}
    </main>
  );
}
