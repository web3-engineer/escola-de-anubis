import type { Texto } from "./carregar";
import { PROIBIDOS } from "./proibidos";

export type Problema = { ancora: string; tipo: "vazio" | "proporcao" | "proibido" | "ancora"; detalhe: string };

/** Faixa de tamanho tradução/original (em caracteres), calibrada nos textos da casa. Fora dela: parágrafo omitido ou inventado. */
export const FAIXA_PADRAO = { min: 0.7, max: 1.8 };

/** Problemas de uma obra traduzida; [] = pode publicar. */
export function conferirObra(t: Texto, faixa = FAIXA_PADRAO): Problema[] {
  const problemas: Problema[] = [];
  const vistas = new Set<string>();
  for (const s of t.secoes) {
    if (vistas.has(s.ancora)) problemas.push({ ancora: s.ancora, tipo: "ancora", detalhe: "âncora repetida" });
    vistas.add(s.ancora);
    if (!s.original || !s.traducao) {
      problemas.push({ ancora: s.ancora, tipo: "vazio", detalhe: !s.original ? "sem original" : "sem tradução" });
      continue;
    }
    if (s.ancora.startsWith("nota-")) continue;
    if (s.original.length > 80) {
      const r = s.traducao.length / s.original.length;
      if (r < faixa.min || r > faixa.max) problemas.push({ ancora: s.ancora, tipo: "proporcao", detalhe: `tradução/original = ${r.toFixed(2)}` });
    }
    for (const p of PROIBIDOS) if (p.termo.test(s.traducao)) problemas.push({ ancora: s.ancora, tipo: "proibido", detalhe: `use “${p.use}”` });
  }
  return problemas;
}
