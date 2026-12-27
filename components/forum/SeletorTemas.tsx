"use client";

import { useState } from "react";
import { INTERESSES, type Interesse } from "@/lib/forum/interesses";
import { IDS_TEMAS, MAX_TEMAS_POST } from "@/lib/forum/temas";

export function SeletorTemas({ inicial = [] }: { inicial?: Interesse[] }) {
  const [escolhidos, setEscolhidos] = useState<Interesse[]>(inicial);
  return <fieldset className="temas-seletor">
    <legend className="font-titulo text-sm text-pergaminho">Temas <span className="font-normal text-cinza">(até {MAX_TEMAS_POST})</span></legend>
    <p className="mt-1 text-sm text-cinza">Ajude a tribo a encontrar sua publicação.</p>
    <input type="hidden" name="temas" value={JSON.stringify(escolhidos)} />
    <div className="mt-3 flex max-h-44 flex-wrap gap-2 overflow-y-auto" aria-label="Temas da publicação">
      {IDS_TEMAS.map((t) => {
        const ativo = escolhidos.includes(t);
        return <label key={t} className="tema-escolha" data-ativo={ativo} data-indisponivel={!ativo && escolhidos.length >= MAX_TEMAS_POST}>
          <input type="checkbox" checked={ativo} disabled={!ativo && escolhidos.length >= MAX_TEMAS_POST} onChange={() => setEscolhidos((lista) => ativo ? lista.filter((x) => x !== t) : [...lista, t])} />
          <span>{INTERESSES[t]}</span>
        </label>;
      })}
    </div>
  </fieldset>;
}
