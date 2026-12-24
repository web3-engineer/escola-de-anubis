import { signosPossiveis } from "@/lib/astro/certeza";
import { NOME_SIGNO, nomesDosSignos } from "@/lib/astro/nomes";
import { signoDe } from "@/lib/astro/signos";
import type { Mapa } from "@/lib/astro/tipos";
import { textoDaBalanca } from "@/lib/balanca/inclinacao";
import { capitulo } from "@/lib/desperto/capitulos";

export type Percurso = { selo: string; caminho: string; balanca: string };

/** As três linhas do que é da pessoa: o céu dela, a porta em que está e a última pesagem. */
export function linhasDoPercurso(d: { mapa: Mapa | null; capitulo: number; completo: boolean; pesagem: { dia: string; pesos: number } | null }): Percurso {
  const asc = d.mapa?.asc ?? null;
  const selo = d.mapa
    ? [`Sol em ${nomesDosSignos(signosPossiveis(d.mapa, "sol"))}`, `Lua em ${nomesDosSignos(signosPossiveis(d.mapa, "lua"))}`, asc === null ? null : `Ascendente em ${NOME_SIGNO[signoDe(asc).signo]}`].filter(Boolean).join(", ")
    : "O seu mapa ainda não foi desenhado.";
  return {
    selo,
    caminho: d.completo ? "As sete portas, atravessadas." : `Porta ${d.capitulo} de 7, ${capitulo(d.capitulo).nome}`,
    balanca: d.pesagem ? textoDaBalanca(d.pesagem.pesos).replace(/\.$/, `, em ${d.pesagem.dia.slice(8, 10)}/${d.pesagem.dia.slice(5, 7)}.`) : "O seu coração ainda não foi pesado.",
  };
}
