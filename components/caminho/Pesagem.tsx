"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Botao } from "@/components/ui/Botao";
import { AreaTexto, Erro, Rotulo } from "@/components/ui/Campo";
import { atravessar, type EstadoPesagem } from "@/lib/caminho/acoes";
import { inclinacao } from "@/lib/caminho/estado";
import { Balanca } from "./Balanca";

/** As três perguntas da porta. A balança se nivela à medida que as respostas chegam; nada é pontuado. */
export function Pesagem({ de, perguntas, ultima }: { de: number; perguntas: readonly string[]; ultima: boolean }) {
  const [estado, agir, enviando] = useActionState<EstadoPesagem, FormData>(atravessar, {});
  const [respostas, setRespostas] = useState<string[]>(() => perguntas.map(() => ""));
  const respondidas = respostas.filter((r) => r.trim().length > 0).length;
  const leve = respondidas === perguntas.length;
  const faltam = perguntas.length - respondidas;
  const situacao = leve ? "O coração está leve como a pena." : `O coração ainda pesa. Falta${faltam === 1 ? "" : "m"} ${faltam} de ${perguntas.length}.`;

  return (
    <form action={agir} className="space-y-8">
      <input type="hidden" name="de" value={de} />
      <div className="sticky top-[calc(4.75rem+1px+env(safe-area-inset-top))] z-10 -mx-5 border-b border-bronze/20 bg-noite/85 px-5 pt-1 pb-2 backdrop-blur md:top-0 md:mx-0 md:px-0 md:pt-2 md:pb-3">
        {/* No celular a balança fica baixa: com o teclado aberto, sobra espaço para escrever. */}
        <Balanca graus={inclinacao(respondidas, perguntas.length)} className="mx-auto h-20 w-auto md:h-36" />
        <p aria-live="polite" className="sr-only text-center font-leitura text-lg text-pergaminho/95 italic md:not-sr-only">
          {situacao}
        </p>
      </div>

      {perguntas.map((p, i) => (
        <div key={i}>
          <Rotulo htmlFor={`r${i}`}>{p}</Rotulo>
          <AreaTexto
            id={`r${i}`}
            name={`r${i}`}
            maxLength={1500}
            value={respostas[i]}
            onChange={(e) => {
              const v = e.target.value;
              setRespostas((rs) => rs.map((r, j) => (j === i ? v : r)));
            }}
            className="min-h-28"
          />
        </div>
      ))}

      <p aria-hidden className="font-leitura text-lg text-pergaminho/95 italic md:hidden">{situacao}</p>
      <Erro>{estado.erro}</Erro>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link href="/caminho" className="py-2 text-sm text-cinza hover:text-pergaminho">Ainda não</Link>
        <Botao type="submit" disabled={!leve || enviando}>
          {enviando ? "Abrindo…" : ultima ? "Encerrar o caminho" : "Atravessar a porta"}
        </Botao>
      </div>
      <p className="text-sm text-cinza">Só você lê estas respostas. Elas ficam guardadas junto da porta atravessada.</p>
    </form>
  );
}
