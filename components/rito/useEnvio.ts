"use client";

import { unstable_rethrow } from "next/navigation";
import { useState, useTransition } from "react";
import type { EstadoForm } from "@/app/rito/acoes";
import { ERRO_CONEXAO } from "@/lib/rito/mensagens";

/** Envia uma etapa do rito ao servidor. Se ele recusar, `aoFalhar` recebe o cartão onde o erro deve aparecer. */
export function useEnvio(aoFalhar: (campo: string | undefined) => void) {
  const [erro, setErro] = useState<string>();
  const [ocupado, iniciar] = useTransition();
  const enviar = (acao: () => Promise<EstadoForm | undefined>) => {
    setErro(undefined);
    iniciar(async () => {
      try {
        const r = await acao();
        if (r?.erro) {
          setErro(r.erro);
          aoFalhar(r.campo);
        }
      } catch (e) {
        unstable_rethrow(e); // redirect() da ação passa por aqui
        setErro(ERRO_CONEXAO);
      }
    });
  };
  return { erro, setErro, ocupado, enviar };
}

export const paraForm = (campos: Record<string, string | boolean | null | undefined>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(campos)) {
    if (v === true) f.set(k, "on");
    else if (typeof v === "string") f.set(k, v);
  }
  return f;
};
