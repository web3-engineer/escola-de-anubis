import type { Mapa } from "@/lib/astro/tipos";
import { signoDe } from "@/lib/astro/signos";
import type { NumeroCapitulo } from "./capitulos";
import type { Pergunta } from "./perguntas";

const PESO_RESPOSTA = 2;

/** Pontos de cada capítulo (índices 1 a 7) só pelas respostas. */
function pontosDasRespostas(respostas: readonly number[], perguntas: Pergunta[]): number[] {
  const pontos = [0, 0, 0, 0, 0, 0, 0, 0];
  respostas.forEach((r, i) => {
    const opcao = Number.isInteger(r) ? perguntas[i]?.opcoes[r] : undefined;
    for (const c of opcao?.capitulos ?? []) pontos[c]! += PESO_RESPOSTA;
  });
  return pontos;
}

/** O capítulo com mais pontos. Empate → menor capítulo. */
function maisForte(pontos: number[]): NumeroCapitulo {
  let melhor = 1;
  for (let c = 2; c <= 7; c++) if (pontos[c]! > pontos[melhor]!) melhor = c;
  return melhor as NumeroCapitulo;
}

/**
 * Capítulo inicial do Mapa do Desperto: cada resposta soma 2 pontos aos capítulos da opção;
 * o mapa soma 1 ponto por indício (Escorpião ou casa 8 → Travessia; casa 12 → Sombra;
 * Sol em Leão → Vontade; Sol em Aquário → Retorno). Empate → menor capítulo.
 */
export function pontuarCapitulo(respostas: readonly number[], mapa: Mapa, perguntas: Pergunta[]): NumeroCapitulo {
  const pontos = pontosDasRespostas(respostas, perguntas);

  const { sol, lua } = mapa.corpos;
  const signosFortes = [sol.signo, lua.signo, ...(mapa.asc === null ? [] : [signoDe(mapa.asc).signo])];
  for (const s of signosFortes) if (s === "escorpiao") pontos[3]! += 1;
  for (const c of [sol.casa, lua.casa]) {
    if (c === 8) pontos[3]! += 1;
    if (c === 12) pontos[2]! += 1;
  }
  if (mapa.corpos.plutao.casa === 12) pontos[2]! += 1;
  if (sol.signo === "leao") pontos[5]! += 1;
  if (sol.signo === "aquario") pontos[7]! += 1;
  return maisForte(pontos);
}

/** Capítulos a que alguma combinação de respostas leva, sem contar o mapa. O admin usa para avisar dos impossíveis. */
export function capitulosPossiveis(perguntas: Pergunta[]): NumeroCapitulo[] {
  let somas = new Map<string, number[]>([["", pontosDasRespostas([], [])]]);
  for (const p of perguntas) {
    const proximas = new Map<string, number[]>();
    for (const base of somas.values())
      for (const o of p.opcoes) {
        const s = [...base];
        for (const c of o.capitulos) s[c]! += PESO_RESPOSTA;
        proximas.set(s.join(), s);
      }
    somas = proximas;
  }
  return [...new Set([...somas.values()].map(maisForte))].sort((a, b) => a - b);
}
