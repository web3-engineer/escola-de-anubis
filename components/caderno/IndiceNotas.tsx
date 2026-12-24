"use client";

import { useState } from "react";
import { filtrosDe, organizarNotas, type Filtro } from "@/lib/caderno/organizar";
import type { PaginaCaderno } from "@/lib/caderno/tipos";
import { FiltroNotas } from "./FiltroNotas";
import { NotaDobrada } from "./NotaDobrada";

/** "Meu caderno" inteiro, separado por livro, carta e notas soltas. */
export function IndiceNotas({ notas }: { notas: PaginaCaderno[] }) {
  const [filtro, setFiltro] = useState<Filtro>("tudo");
  const [busca, setBusca] = useState("");
  const grupos = organizarNotas(notas, { filtro, busca });
  return (
    <div className="space-y-8">
      {notas.length > 1 && <FiltroNotas filtros={filtrosDe(notas)} filtro={filtro} aoFiltrar={setFiltro} busca={busca} aoBuscar={setBusca} />}
      {grupos.length === 0 && <p role="status" className="font-leitura text-lg text-cinza italic">Nenhuma nota com isso.</p>}
      {grupos.map((g) => (
        <section key={g.chave}>
          <h2 className="font-titulo text-[1.2rem] text-ouro">{g.nome}</h2>
          <ul className="mt-1 divide-y divide-bronze/20">
            {g.notas.map((n) => <li key={n.id}><NotaDobrada nota={n} aberta={notas.length === 1} /></li>)}
          </ul>
        </section>
      ))}
    </div>
  );
}
