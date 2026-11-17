import { signoDe } from "@/lib/astro/signos";
import type { Mapa } from "@/lib/astro/tipos";
import type { VerbeteResumo } from "@/lib/biblioteca/carregar";

/** O que no mapa e no capítulo da pessoa pode casar com as tags dos verbetes. */
export function tagsDaPessoa(mapa: Mapa, capitulo: number): string[] {
  const t = new Set<string>([`signo:${mapa.corpos.sol.signo}`, `signo:${mapa.corpos.lua.signo}`, `capitulo:${capitulo}`]);
  if (mapa.asc !== null) t.add(`signo:${signoDe(mapa.asc).signo}`);
  for (const casa of [mapa.corpos.sol.casa, mapa.corpos.lua.casa, mapa.nodoNorte.casa]) if (casa) t.add(`casa:${casa}`);
  return [...t];
}

/** Verbete com mais tags em comum com a pessoa; empate → ordem alfabética do título. */
export function recomendarVerbete(mapa: Mapa, capitulo: number, verbetes: VerbeteResumo[]): VerbeteResumo | null {
  if (verbetes.length === 0) return null;
  const minhas = new Set(tagsDaPessoa(mapa, capitulo));
  const comuns = (v: VerbeteResumo) => v.tags.filter((t) => minhas.has(t)).length;
  return [...verbetes].sort((a, b) => comuns(b) - comuns(a) || a.titulo.localeCompare(b.titulo, "pt"))[0]!;
}
