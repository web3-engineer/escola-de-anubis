"use client";

import { FILTROS, type Filtro } from "@/lib/caderno/organizar";

/** Procurar e separar as notas: o mesmo no painel do caderno (papel) e na página "Meu caderno" (noite). */
export function FiltroNotas({ filtros, filtro, aoFiltrar, busca, aoBuscar, papel = false }: { filtros: Filtro[]; filtro: Filtro; aoFiltrar: (f: Filtro) => void; busca: string; aoBuscar: (b: string) => void; papel?: boolean }) {
  return (
    <div className={`filtro-notas ${papel ? "filtro-papel" : ""}`}>
      <input type="search" value={busca} onChange={(e) => aoBuscar(e.target.value)} aria-label="Procurar nas notas" placeholder="Procurar nas notas" />
      {filtros.length > 0 && (
        <div role="group" aria-label="Mostrar" className="flex flex-wrap gap-2">
          {FILTROS.filter((f) => filtros.includes(f.id)).map((f) => (
            <button key={f.id} type="button" aria-pressed={filtro === f.id} onClick={() => aoFiltrar(f.id)}>{f.nome}</button>
          ))}
        </div>
      )}
    </div>
  );
}
