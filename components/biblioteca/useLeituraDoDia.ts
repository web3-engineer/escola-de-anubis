"use client";

import { useCallback, useRef } from "react";
import { marcarCuidado } from "@/lib/cuidados/acoes";
import { ESTUDO } from "@/lib/cuidados/cuidados";
import { diaLocal } from "@/lib/ritual/dia";

/** Quantos trechos lidos já são a leitura do dia. Num capítulo curto, metade dele. */
const BASTAM = 5;

/** Ler é o que cumpre o estudo de hoje: depois de alguns trechos, o passo do Templo se marca sozinho, sem interromper. */
export function useLeituraDoDia(trechos: number): (ancora: string) => void {
  const lidos = useRef(new Set<string>());
  const guardado = useRef(false);
  return useCallback(
    (ancora) => {
      lidos.current.add(ancora);
      if (guardado.current || lidos.current.size < Math.min(BASTAM, Math.ceil(trechos / 2))) return;
      guardado.current = true;
      // Sem sinal: o próximo trecho tenta de novo.
      marcarCuidado(diaLocal(new Date(), Intl.DateTimeFormat().resolvedOptions().timeZone), ESTUDO, true).then(
        (r) => void (guardado.current = r.ok),
        () => void (guardado.current = false),
      );
    },
    [trechos],
  );
}
