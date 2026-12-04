"use client";

import { useRouter } from "next/navigation";
import { Botao } from "@/components/ui/Botao";

/** Botão simples de seguir: a sessão mudou, então troca de rota e recarrega. */
export function Seguir({ href }: { href: string }) {
  const router = useRouter();
  return (
    <Botao
      type="button"
      onClick={() => {
        router.replace(href);
        router.refresh();
      }}
    >
      Seguir
    </Botao>
  );
}
