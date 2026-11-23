"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { useCaderno } from "@/components/caderno/CadernoProvider";
import { marcarProva } from "@/lib/caminho/acoes";
import type { Prova } from "@/lib/caminho/portas";

/** Uma prova da porta atual: o losango marca (é a própria pessoa quem diz que cumpriu), o link leva aonde se cumpre. */
export function ProvaItem({ prova, feita }: { prova: Prova; feita: boolean }) {
  const [marcada, setMarcada] = useOptimistic(feita);
  const [, iniciar] = useTransition();
  const [erro, setErro] = useState<string>();
  const { abrir } = useCaderno();

  function alternar() {
    const nova = !marcada;
    iniciar(async () => {
      setMarcada(nova);
      const r = await marcarProva(prova.id, nova);
      setErro(r.ok ? undefined : r.erro);
    });
  }

  const acao = "text-sm text-ouro underline-offset-4 hover:underline py-1.5 inline-block";
  return (
    <li className="flex gap-2 py-2.5">
      <button
        type="button"
        role="checkbox"
        aria-checked={marcada}
        aria-label={`${marcada ? "Desmarcar" : "Marcar como cumprida"}: ${prova.texto}`}
        onClick={alternar}
        className="-ml-2 flex h-10 w-10 shrink-0 items-center justify-center"
      >
        <span
          aria-hidden
          className={`block h-4 w-4 rotate-45 border transition-colors duration-500 ${marcada ? "border-ouro bg-ouro shadow-[0_0_10px_rgb(201_164_92/0.6)]" : "border-bronze/70"}`}
        />
      </button>
      <div className="min-w-0 pt-1.5">
        <p className={`font-leitura text-lg leading-snug transition-colors ${marcada ? "text-cinza" : "text-pergaminho/95"}`}>{prova.texto}</p>
        {prova.onde.tipo === "link" ? (
          <Link href={prova.onde.href} className={acao}>{prova.onde.rotulo}</Link>
        ) : (
          <button type="button" onClick={() => abrir()} className={acao}>{prova.onde.rotulo}</button>
        )}
        {erro && <p role="alert" className="text-sm text-[#e9a297]">{erro}</p>}
      </div>
    </li>
  );
}
