"use client";

import type { Secao } from "@/lib/biblioteca/carregar";
import { BarraVoz } from "./BarraVoz";
import { LeitorLivro } from "./LeitorLivro";
import { useNarracao } from "./useNarracao";

/** Capítulo com leitura em pergaminho e narração ligadas: o parágrafo lido fica destacado e acompanha a voz. */
export function CapituloLivro({ obra, cap, secoes, proximoCapitulo }: { obra: string; cap: number; secoes: Secao[]; proximoCapitulo?: string }) {
  const n = useNarracao(obra, secoes);
  return (
    <>
      <LeitorLivro obra={obra} cap={cap} secoes={secoes} ativa={n.ativa} aoOuvir={(a) => void n.tocar(a)} />
      <BarraVoz n={n} proximoCapitulo={proximoCapitulo} />
    </>
  );
}
