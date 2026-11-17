import type { Mapa } from "@/lib/astro/tipos";
import { signoDe } from "@/lib/astro/signos";
import type { NumeroCapitulo } from "./capitulos";
import { PERGUNTAS } from "./perguntas";

/**
 * Capítulo inicial do Mapa do Desperto: cada resposta soma 2 pontos aos capítulos da opção;
 * o mapa soma 1 ponto por indício (Escorpião ou casa 8 → Travessia; casa 12 → Sombra;
 * Sol em Leão → Vontade; Sol em Aquário → Retorno). Empate → menor capítulo.
 */
export function pontuarCapitulo(respostas: number[], mapa: Mapa): NumeroCapitulo {
  const pontos = [0, 0, 0, 0, 0, 0, 0, 0];

  respostas.forEach((r, i) => {
    const opcao = Number.isInteger(r) ? PERGUNTAS[i]?.opcoes[r] : undefined;
    if (!opcao) return;
    for (const c of opcao.capitulos) pontos[c] += 2;
  });

  const { sol, lua } = mapa.corpos;
  const signosFortes = [sol.signo, lua.signo, ...(mapa.asc === null ? [] : [signoDe(mapa.asc).signo])];
  for (const s of signosFortes) if (s === "escorpiao") pontos[3] += 1;
  for (const c of [sol.casa, lua.casa]) {
    if (c === 8) pontos[3] += 1;
    if (c === 12) pontos[2] += 1;
  }
  if (mapa.corpos.plutao.casa === 12) pontos[2] += 1;
  if (sol.signo === "leao") pontos[5] += 1;
  if (sol.signo === "aquario") pontos[7] += 1;

  let melhor = 1;
  for (let c = 2; c <= 7; c++) if (pontos[c] > pontos[melhor]) melhor = c;
  return melhor as NumeroCapitulo;
}
