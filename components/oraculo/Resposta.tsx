"use client";

import { useState } from "react";
import type { Camadas } from "@/lib/oraculo/camadas";
import { MarkdownOraculo } from "./MarkdownOraculo";

const NOMES: [keyof Camadas, string, string][] = [
  ["antiga", "Antiga", "o que as tradições registraram"],
  ["recente", "Recente", "quem viu ou registrou hoje"],
  ["pessoal", "Pessoal", "o que isso diz ao seu Selo"],
];

/** As três camadas: abas no celular, seções empilhadas no desktop. Uma resposta sem seções aparece inteira. */
export function Resposta({ camadas, verbetes, links }: { camadas: Camadas; verbetes: Record<string, string>; links: string[] }) {
  const presentes = NOMES.filter(([k]) => camadas[k]);
  const [aba, setAba] = useState<keyof Camadas>(presentes[0]?.[0] ?? "pessoal");
  if (presentes.length <= 1) return <MarkdownOraculo texto={presentes[0] ? camadas[presentes[0][0]] : ""} verbetes={verbetes} links={links} />;
  return (
    <div>
      <div role="tablist" className="mb-4 flex border-b border-bronze/30 md:hidden">
        {presentes.map(([k, nome]) => (
          <button
            key={k}
            role="tab"
            type="button"
            aria-selected={aba === k}
            onClick={() => setAba(k)}
            className={`flex-1 border-b-2 py-2 font-titulo text-sm tracking-[0.12em] ${aba === k ? "border-ouro text-ouro" : "border-transparent text-cinza"}`}
          >
            {nome}
          </button>
        ))}
      </div>
      <div className="space-y-7">
        {presentes.map(([k, nome, sub]) => (
          <section key={k} className={`${aba === k ? "block" : "hidden"} md:block`}>
            <p className="mb-2 hidden font-titulo text-[0.75rem] tracking-[0.2em] text-brasa md:block">
              {nome.toUpperCase()} <span className="tracking-normal text-cinza normal-case">· {sub}</span>
            </p>
            <MarkdownOraculo texto={camadas[k]} verbetes={verbetes} links={links} />
          </section>
        ))}
      </div>
    </div>
  );
}
