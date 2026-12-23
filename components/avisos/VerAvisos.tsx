"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { marcarVistos } from "@/lib/avisos/acoes";

/** Quem abre a página de que um aviso falava já viu a novidade: o aviso conta como lido e a bolinha se apaga. */
export function VerAvisos({ paginas }: { paginas: string[] }) {
  const caminho = usePathname();
  const pendente = paginas.includes(caminho);
  useEffect(() => {
    if (pendente) void marcarVistos(caminho).catch(() => {});
  }, [caminho, pendente]);
  return null;
}
