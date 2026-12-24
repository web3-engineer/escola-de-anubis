"use client";

import Image from "next/image";
import { useOptimistic, useState, useTransition } from "react";
import { LinkLeitura } from "@/components/biblioteca/LinkLeitura";
import { useCaderno } from "@/components/caderno/CadernoProvider";
import type { Onde } from "@/lib/caminho/portas";
import type { Livro } from "@/lib/estudos/etapas";
import { Losango } from "./Losango";

/** Uma tarefa que a própria pessoa marca: o losango diz que cumpriu, o link leva aonde se cumpre. Tarefa de leitura mostra a capa do livro. */
export function TarefaItem({ texto, onde, feita, marcar, livro }: { texto: string; onde: Onde | null; feita: boolean; livro?: Livro; marcar: (feito: boolean) => Promise<{ ok: boolean; erro?: string }> }) {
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
      <div className="min-w-0 flex-1 pt-1.5">
        <p className={`font-leitura text-lg leading-snug transition-colors ${marcada ? "text-cinza" : "text-pergaminho/95"}`}>{texto}</p>
        {onde?.tipo === "link" && <LinkLeitura href={onde.href} className={acao}>{onde.rotulo}</LinkLeitura>}
        {onde?.tipo === "caderno" && <button type="button" onClick={() => abrir()} className={acao}>{onde.rotulo}</button>}
        {erro && <p role="alert" className="text-sm text-[#e9a297]">{erro}</p>}
      </div>
      {livro && onde?.tipo === "link" && (
        // O link com texto já leva ao livro: para o leitor de tela e o teclado, a capa seria repetição.
        <LinkLeitura href={onde.href} livro={{ ...livro, titulo: "" }} aria-hidden tabIndex={-1} className="relative mt-1.5 block h-20 w-14 shrink-0 overflow-hidden rounded-[2px_3px_3px_2px] border border-[#d6b46a]/40 shadow-md transition-transform hover:-translate-y-0.5" style={{ background: livro.cor ?? "#3a2a2a" }}>
          <span data-capa className="absolute inset-0 block" style={{ background: livro.cor ?? "#3a2a2a" }}>{livro.capa && <Image src={livro.capa} alt="" fill sizes="56px" className="object-cover" />}</span>
        </LinkLeitura>
      )}
    </li>
  );
}
