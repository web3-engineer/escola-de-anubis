"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { useCaderno } from "@/components/caderno/CadernoProvider";
import type { Onde } from "@/lib/caminho/portas";
import { Losango } from "./Losango";

/** Uma tarefa que a própria pessoa marca: o losango diz que cumpriu, o link leva aonde se cumpre. */
export function TarefaItem({ texto, onde, feita, marcar }: { texto: string; onde: Onde | null; feita: boolean; marcar: (feito: boolean) => Promise<{ ok: boolean; erro?: string }> }) {
  const [marcada, setMarcada] = useOptimistic(feita);
  const [, iniciar] = useTransition();
  const [erro, setErro] = useState<string>();
  const { abrir } = useCaderno();

  function alternar() {
    const nova = !marcada;
    iniciar(async () => {
      setMarcada(nova);
      const r = await marcar(nova);
      setErro(r.ok ? undefined : r.erro);
    });
  }

  const acao = "text-sm text-ouro underline-offset-4 hover:underline py-1.5 inline-block";
  return (
    <li className="flex gap-2 py-2.5">
      <Losango marcada={marcada} rotulo={texto} aoTocar={alternar} />
      <div className="min-w-0 pt-1.5">
        <p className={`font-leitura text-lg leading-snug transition-colors ${marcada ? "text-cinza" : "text-pergaminho/95"}`}>{texto}</p>
        {onde?.tipo === "link" && <Link href={onde.href} className={acao}>{onde.rotulo}</Link>}
        {onde?.tipo === "caderno" && <button type="button" onClick={() => abrir()} className={acao}>{onde.rotulo}</button>}
        {erro && <p role="alert" className="text-sm text-[#e9a297]">{erro}</p>}
      </div>
    </li>
  );
}
