export const TRADICOES = [
  { slug: "cabala", nome: "Cabala e Yetzirah" },
  { slug: "egito", nome: "Egito" },
  { slug: "sumeria", nome: "Suméria" },
  { slug: "vedas", nome: "Vedas" },
  { slug: "dogon", nome: "Dogon" },
  { slug: "maias", nome: "Maias" },
  { slug: "hermetismo", nome: "Hermetismo" },
  { slug: "alquimia", nome: "Alquimia" },
  { slug: "thelema", nome: "Thelema" },
  { slug: "ocultismo-moderno", nome: "Ocultismo moderno" },
] as const;

export type Tradicao = (typeof TRADICOES)[number]["slug"];
export const nomeTradicao = (slug: string) => TRADICOES.find((t) => t.slug === slug)?.nome ?? slug;
