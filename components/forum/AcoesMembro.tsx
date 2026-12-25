"use client";

import Link from "next/link";
import { useOptimistic, useTransition } from "react";
import { bloquear, seguir } from "@/lib/forum/acoes";

type Estado = { sigo: boolean; bloqueei: boolean };
const BOTAO = "flex h-11 flex-1 items-center justify-center rounded-lg px-4 font-titulo text-[0.95rem] transition-colors";

/** Seguir e escrever, lado a lado; bloquear fica embaixo, discreto. */
export function AcoesMembro({ alvo, sigo, bloqueei, semMensagem = false, children }: { alvo: string; sigo: boolean; bloqueei: boolean; /** Ninguém lê a caixa desta conta. */ semMensagem?: boolean; children?: React.ReactNode }) {
  const [estado, mudar] = useOptimistic<Estado, Partial<Estado>>({ sigo, bloqueei }, (e, m) => ({ ...e, ...m }));
  const [, iniciar] = useTransition();
  return (
    <div>
      {!estado.bloqueei && (
        <div className="flex gap-2.5">
          <button
            type="button"
            aria-pressed={estado.sigo}
            onClick={() => iniciar(async () => { mudar({ sigo: !estado.sigo }); await seguir(alvo, !estado.sigo); })}
            className={`${BOTAO} ${estado.sigo ? "border border-bronze/50 text-pergaminho hover:border-ouro" : "bg-ouro text-noite hover:brightness-110"}`}
          >
            {estado.sigo ? "Seguindo" : "Seguir"}
          </button>
          {!semMensagem && <Link href={`/mensagens/com/${alvo}`} className={`${BOTAO} border border-bronze/50 text-pergaminho hover:border-ouro`}>Mensagem</Link>}
        </div>
      )}
      <div className="mt-1 flex flex-wrap items-start gap-x-5">
        <button
          type="button"
          onClick={() => {
            if (!estado.bloqueei && !confirm("Bloquear esta pessoa? Você deixa de ver o que ela publica, e nenhuma das duas consegue escrever para a outra.")) return;
            iniciar(async () => { mudar({ bloqueei: !estado.bloqueei, sigo: false }); await bloquear(alvo, !estado.bloqueei); });
          }}
          className="py-1.5 text-xs text-cinza hover:text-brasa"
        >
          {estado.bloqueei ? "Desbloquear" : "Bloquear"}
        </button>
        {children}
      </div>
    </div>
  );
}
