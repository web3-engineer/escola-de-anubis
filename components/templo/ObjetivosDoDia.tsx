"use client";

import { ObjetivoCarta, type Objetivo } from "@/components/mesa/ObjetivoCarta";
import { useDiaLocal } from "@/components/mesa/useDiaLocal";

export function ObjetivosDoDia({ objetivos }: { objetivos: Objetivo[] }) {
  const local = useDiaLocal();
  const hoje = local ? objetivos.filter((o) => o.dia === local.hoje) : [];
  if (!hoje.length) return null;
  return <section aria-labelledby="objetivos-cartas">
    <h2 id="objetivos-cartas" className="font-titulo text-lg text-ouro">Objetivos das cartas de hoje</h2>
    <p className="mt-1 font-leitura text-lg text-cinza">Cada carta que você tirou trouxe uma prática para o seu dia.</p>
    <div className="mt-3 grid gap-3 md:grid-cols-2">{hoje.map((o) => <ObjetivoCarta key={o.id} objetivo={o} />)}</div>
  </section>;
}
