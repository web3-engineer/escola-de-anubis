import { ehEstante, type EstanteSlug } from "./estantes";
import { ehNatureza, type Natureza } from "./natureza";
import { TRADICOES } from "./tradicoes";

/** Filtros da Biblioteca. Na URL o trecho de livro é `tipo=trecho`; internamente é "texto" (como em ResultadoBusca). */
export type FiltrosBusca = { tipo?: "verbete" | "livro" | "texto"; natureza?: Natureza; tradicao?: string; estante?: EstanteSlug };

const TIPO_DA_URL: Record<string, FiltrosBusca["tipo"]> = { verbete: "verbete", livro: "livro", trecho: "texto" };
export const TIPO_NA_URL = { verbete: "verbete", livro: "livro", texto: "trecho" } as const;

/** Um único valor por filtro; qualquer coisa estranha é ignorada (a página nunca quebra por causa da URL). */
export function lerFiltros(sp: Record<string, string | string[] | undefined>): FiltrosBusca {
  const um = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const f: FiltrosBusca = {};
  const tipo = TIPO_DA_URL[um("tipo") ?? ""];
  if (tipo) f.tipo = tipo;
  const natureza = um("natureza");
  if (natureza && ehNatureza(natureza)) f.natureza = natureza;
  const tradicao = um("tradicao");
  if (tradicao && TRADICOES.some((t) => t.slug === tradicao)) f.tradicao = tradicao;
  const estante = um("estante");
  if (estante && ehEstante(estante)) f.estante = estante;
  return f;
}

export const filtrosAtivos = (f: FiltrosBusca) => Boolean(f.tipo || f.natureza || f.tradicao || f.estante);
