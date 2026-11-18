/** Estantes da seção de livros (os verbetes seguem organizados pelas tradições). Ordem = ordem na Biblioteca. */
export const ESTANTES = [
  { slug: "egito", nome: "Egito e Mesopotâmia" },
  { slug: "hermetismo", nome: "Hermetismo, gnose e mistérios" },
  { slug: "alquimia", nome: "Alquimia e Rosa-Cruz" },
  { slug: "cabala", nome: "Cabala, número e cor" },
  { slug: "magia", nome: "Magia e adivinhação" },
  { slug: "oriente", nome: "Oriente" },
  { slug: "sonhos", nome: "Sonhos, consciência e o invisível" },
  { slug: "populares", nome: "Tradições populares e xamanismo" },
] as const;

export type EstanteSlug = (typeof ESTANTES)[number]["slug"];
export const ehEstante = (s: string): s is EstanteSlug => ESTANTES.some((e) => e.slug === s);
export const nomeEstante = (s: string) => ESTANTES.find((e) => e.slug === s)?.nome ?? s;
