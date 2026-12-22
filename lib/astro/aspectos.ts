import { CORPOS, type Corpo, type Mapa } from "./tipos";

/** Orbes da Escola, em graus; são uma convenção editorial, não uma medida científica. */
const DEFINICOES = [
  { aspecto: "conjunção", angulo: 0, limite: 6 },
  { aspecto: "sextil", angulo: 60, limite: 4 },
  { aspecto: "quadratura", angulo: 90, limite: 6 },
  { aspecto: "trígono", angulo: 120, limite: 6 },
  { aspecto: "oposição", angulo: 180, limite: 6 },
] as const;
export type AspectoNatal = { corpoA: Corpo; corpoB: Corpo; aspecto: (typeof DEFINICOES)[number]["aspecto"]; orbe: number };

export function aspectoNatal(a: number, b: number): Pick<AspectoNatal, "aspecto" | "orbe"> | null {
  const angulo = Math.abs((((a - b + 540) % 360) + 360) % 360 - 180);
  const candidato = DEFINICOES.map((d) => ({ ...d, orbe: Math.abs(angulo - d.angulo) }))
    .filter((d) => d.orbe <= d.limite).sort((x, y) => x.orbe - y.orbe)[0];
  return candidato ? { aspecto: candidato.aspecto, orbe: candidato.orbe } : null;
}

export function aspectosNatais(mapa: Mapa): AspectoNatal[] {
  if (!mapa.horaConhecida) return [];
  const resultado: AspectoNatal[] = [];
  for (let i = 0; i < CORPOS.length; i++) for (let j = i + 1; j < CORPOS.length; j++) {
    const corpoA = CORPOS[i], corpoB = CORPOS[j];
    const aspecto = aspectoNatal(mapa.corpos[corpoA].lon, mapa.corpos[corpoB].lon);
    if (aspecto) resultado.push({ corpoA, corpoB, ...aspecto });
  }
  return resultado.sort((a, b) => a.orbe - b.orbe);
}

/** Os planetas rápidos dizem da pessoa; aspectos só entre os lentos valem para uma geração inteira. */
export const PESSOAIS: readonly Corpo[] = ["sol", "lua", "mercurio", "venus", "marte"];

/** Os aspectos mais exatos que tocam ao menos um planeta pessoal ("mais forte = mais exato" é convenção da Escola). */
export const aspectosFortes = (mapa: Mapa, quantos = 3): AspectoNatal[] =>
  aspectosNatais(mapa).filter((a) => PESSOAIS.includes(a.corpoA)).slice(0, quantos);
