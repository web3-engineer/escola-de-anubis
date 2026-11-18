"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Botao } from "@/components/ui/Botao";
import { marcarTodasLidas } from "@/lib/avisos/acoes";
import { chamarServidor } from "@/lib/ritual/chamar";

export function MarcarTodas({ desabilitado }: { desabilitado: boolean }) {
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  return (
    <Botao
      type="button"
      variante="sutil"
      disabled={desabilitado || pendente}
      onClick={() =>
        iniciar(async () => {
          const c = await chamarServidor(marcarTodasLidas);
          if (c.ok) router.refresh();
        })
      }
    >
      Marcar todas como lidas
    </Botao>
  );
}
