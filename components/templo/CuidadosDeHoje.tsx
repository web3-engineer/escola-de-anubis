"use client";

import { Losango } from "@/components/caminho/Losango";
import type { Cuidado } from "@/lib/cuidados/cuidados";
import { Meditacao } from "./Meditacao";

/** As coisas simples do dia. Não têm ordem: a pessoa marca o que fez. */
export function CuidadosDeHoje({ cuidados, feitos, marcar, erro }: { cuidados: Cuidado[]; feitos: string[]; marcar: (id: string, feito: boolean) => void; erro?: string }) {
  return (
    <>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="font-titulo text-[1.1rem] text-ouro">Cuidados de hoje</h3>
        <p className="shrink-0 text-sm text-cinza">{feitos.length} de {cuidados.length}</p>
      </div>
      <p className="mt-0.5 font-leitura text-[1.05rem] text-pergaminho/85 italic">O seu corpo também é templo. Sem ordem e sem pressa: três já completam o passo.</p>
      <ul className="mt-2 divide-y divide-bronze/15">
        {cuidados.map((c) => {
          const feito = feitos.includes(c.id);
          return (
            <li key={c.id} className="flex gap-2 py-2">
              <Losango marcada={feito} rotulo={c.nome} aoTocar={() => marcar(c.id, !feito)} />
              <div className="min-w-0 flex-1 pt-1.5">
                <p className={`font-leitura text-lg leading-snug transition-colors ${feito ? "text-cinza" : "text-pergaminho/95"}`}>{c.nome}</p>
                <p className="text-sm text-cinza">{c.texto}</p>
                {c.medita && <Meditacao aoTerminar={() => marcar(c.id, true)} />}
              </div>
            </li>
          );
        })}
      </ul>
      {erro && <p role="alert" className="mt-2 text-sm text-[#e9a297]">{erro}</p>}
    </>
  );
}
