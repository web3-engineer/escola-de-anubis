"use client";

import type { Secao } from "@/lib/biblioteca/carregar";
import { BarraVoz } from "./BarraVoz";
import { LeitorLivro } from "./LeitorLivro";
import { useLeituraDoDia } from "./useLeituraDoDia";
import { useNarracao } from "./useNarracao";

/** Capítulo com leitura em pergaminho e narração ligadas: o parágrafo lido fica destacado e acompanha a voz. */
export function CapituloLivro({ obra, cap, secoes, livro, proximoCapitulo }: { obra: string; cap: number; secoes: Secao[]; livro: { titulo: string; href: string }; proximoCapitulo?: string }) {
  const n = useNarracao(obra, secoes);
  const ler = useLeituraDoDia(secoes.length);
  return (
    <>
      <LeitorLivro obra={obra} cap={cap} secoes={secoes} livro={livro} aoLer={ler} ativa={n.ativa} aoOuvir={(a) => void n.tocar(a)} />
      <BarraVoz n={n} proximoCapitulo={proximoCapitulo} />
    </>
  );
}
