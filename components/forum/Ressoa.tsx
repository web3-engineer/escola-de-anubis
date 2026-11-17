"use client";

import { useOptimistic, useTransition } from "react";
import { ressoar } from "@/lib/forum/acoes";

/** A única reação da Escola. Mostra só se você ressoou e quantos, sem ranking. */
export function Ressoa({ postId, ressoa, euRessoei }: { postId: string; ressoa: number; euRessoei: boolean }) {
  const [estado, otimista] = useOptimistic({ n: ressoa, eu: euRessoei }, (_, eu: boolean) => ({ n: ressoa + (eu ? 1 : 0) - (euRessoei ? 1 : 0), eu }));
  const [, iniciar] = useTransition();
  return (
    <button
      type="button"
      aria-pressed={estado.eu}
      onClick={() =>
        iniciar(async () => {
          otimista(!estado.eu);
          await ressoar(postId, !estado.eu);
        })
      }
      className={`inline-flex items-center gap-1.5 text-sm transition-colors ${estado.eu ? "text-ouro" : "text-cinza hover:text-pergaminho"}`}
    >
      <span aria-hidden>{estado.eu ? "◉" : "○"}</span> Ressoa{estado.n > 0 ? ` · ${estado.n}` : ""}
    </button>
  );
}
