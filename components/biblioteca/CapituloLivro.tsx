"use client";

import type { Secao } from "@/lib/biblioteca/carregar";
import { BarraVoz } from "./BarraVoz";
import { LeitorLivro } from "./LeitorLivro";
import { useLeituraDoDia } from "./useLeituraDoDia";
import { useNarracao } from "./useNarracao";

/** Capítulo com leitura em pergaminho e narração ligadas: o parágrafo lido fica destacado e acompanha a voz. */
export function CapituloLivro({ obra, cap, secoes, idioma, notas, livro, proximoCapitulo }: { obra: string; cap: number; secoes: Secao[]; idioma: string; notas: Record<string, number>; livro: { titulo: string; href: string }; proximoCapitulo?: string }) {
  const n = useNarracao(obra, secoes, idioma);
  const ler = useLeituraDoDia(secoes.length);
  return (
    <>
      <LeitorLivro obra={obra} cap={cap} secoes={secoes} idioma={idioma} notas={notas} livro={livro} aoLer={ler} ativa={n.ativa} aoOuvir={(a) => void n.tocar(a)} />
      <BarraVoz n={n} idioma={idioma} proximoCapitulo={proximoCapitulo} />
    </>
  );
}
