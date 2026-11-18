"use client";

import { useOptimistic, useTransition } from "react";
import { bloquear, seguir } from "@/lib/forum/acoes";

type Estado = { sigo: boolean; bloqueei: boolean };

export function AcoesMembro({ alvo, sigo, bloqueei }: { alvo: string; sigo: boolean; bloqueei: boolean }) {
  const [estado, mudar] = useOptimistic<Estado, Partial<Estado>>({ sigo, bloqueei }, (e, m) => ({ ...e, ...m }));
  const [, iniciar] = useTransition();
  return (
    <div className="flex flex-wrap gap-3">
      {!estado.bloqueei && (
        <button
          type="button"
          onClick={() => iniciar(async () => { mudar({ sigo: !estado.sigo }); await seguir(alvo, !estado.sigo); })}
          className={`border px-4 py-2 font-titulo text-sm tracking-[0.08em] ${estado.sigo ? "border-ouro text-ouro" : "border-bronze/50 text-pergaminho/95 hover:border-ouro/70"}`}
        >
          {estado.sigo ? "Seguindo" : "Seguir"}
        </button>
      )}
      <button
        type="button"
        onClick={() => {
          if (!estado.bloqueei && !confirm("Bloquear esta pessoa? Você deixa de ver os relatos e comentários dela.")) return;
          iniciar(async () => { mudar({ bloqueei: !estado.bloqueei, sigo: false }); await bloquear(alvo, !estado.bloqueei); });
        }}
        className="px-2 py-2 text-sm text-cinza hover:text-brasa"
      >
        {estado.bloqueei ? "Desbloquear" : "Bloquear"}
      </button>
    </div>
  );
}
