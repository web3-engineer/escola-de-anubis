"use client";

import { useState } from "react";
import type { Secao } from "@/lib/biblioteca/carregar";

/** Original e tradução da Escola lado a lado (desktop) ou alternados por aba (celular). Âncoras = id de cada seção. */
export function Leitor({ capitulos }: { capitulos: { titulo: string; secoes: Secao[] }[] }) {
  const [coluna, setColuna] = useState<"traducao" | "original">("traducao");
  const aba = (c: typeof coluna, rotulo: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={coluna === c}
      onClick={() => setColuna(c)}
      className={`flex-1 border-b-2 py-2 font-titulo text-sm tracking-[0.12em] ${coluna === c ? "border-ouro text-ouro" : "border-transparent text-cinza"}`}
    >
      {rotulo}
    </button>
  );
  return (
    <div className="mt-8">
      <div role="tablist" className="sticky top-0 z-10 flex bg-noite/95 md:hidden">
        {aba("traducao", "TRADUÇÃO DA ESCOLA")}
        {aba("original", "ORIGINAL")}
      </div>
      <div className="mb-2 hidden grid-cols-2 gap-8 font-titulo text-[0.75rem] tracking-[0.2em] text-bronze md:grid">
        <span>ORIGINAL</span>
        <span>TRADUÇÃO DA ESCOLA</span>
      </div>
      {capitulos.map((c) => (
        <section key={c.titulo} className="mt-8">
          <h2 className="mb-4 font-titulo text-[1.3rem] tracking-[0.04em] text-ouro">{c.titulo}</h2>
          <ol className="space-y-1">
            {c.secoes.map((s) => (
              <li key={s.ancora} id={s.ancora} className="scroll-mt-16 py-2 target:bg-sangue/25 md:grid md:grid-cols-2 md:gap-8">
                <a href={`#${s.ancora}`} className="mb-1 block font-titulo text-[0.72rem] tracking-[0.15em] text-bronze md:col-span-2">
                  {s.ancora.replace("-", ":")}
                </a>
                <p lang="en" className={`${coluna === "original" ? "block" : "hidden"} whitespace-pre-line font-leitura text-[1.12rem] leading-relaxed text-pergaminho/80 md:block`}>
                  {s.original}
                </p>
                <p className={`${coluna === "traducao" ? "block" : "hidden"} whitespace-pre-line font-leitura text-[1.12rem] leading-relaxed text-pergaminho md:block`}>
                  {s.traducao}
                </p>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
