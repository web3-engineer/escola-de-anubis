import type { Produto } from "./produto";

/** Singular simples do português, palavra a palavra: "cristais" → "cristal", "elixires" → "elixir", "óleos" → "oleo". */
function singular(palavra: string): string {
  if (palavra.length > 4 && palavra.endsWith("ais")) return `${palavra.slice(0, -3)}al`;
  if (palavra.length > 4 && /[rsz]es$/.test(palavra)) return palavra.slice(0, -2);
  if (palavra.length > 3 && palavra.endsWith("s")) return palavra.slice(0, -1);
  return palavra;
}

/** Chave de comparação de categorias: sem caixa, sem acento, sem espaços sobrando e no singular. */
export function chaveCategoria(nome: string): string {
  return nome
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map(singular)
    .join(" ");
}

/** `apelidos`: outras categorias que usam a mesma arte e subtítulo, mas mantêm o nome com que foram escritas. */
type Conhecida = { chave: string; nome: string; subtitulo: string; arte: string; apelidos: string[] };

const conhecida = (nome: string, subtitulo: string, arquivo: string, apelidos: string[] = []): Conhecida => ({
  chave: chaveCategoria(nome),
  nome,
  subtitulo,
  arte: `/arte/cartoes/${arquivo}.webp`,
  apelidos: apelidos.map(chaveCategoria),
});

/** As categorias desenhadas no mockup da Loja, com arte e subtítulo próprios. */
export const CATEGORIAS_CONHECIDAS: Conhecida[] = [
  conhecida("Livros", "Obras e edições da Escola", "livros"),
  conhecida("Baralhos", "Tarôs e oráculos autorais", "baralhos", ["Oráculos", "Tarôs"]),
  conhecida("Amuletos", "Consagração e proteção", "amuletos"),
  conhecida("Cristais", "Pedras de poder e cura", "cristais"),
  conhecida("Incensos", "Ervas, resinas e defumações", "incensos"),
  conhecida("Elixires", "Óleos, essências e fórmulas", "elixires", ["Óleos", "Essências", "Aromas"]),
];

export type CategoriaVitrine = { nome: string; chave: string; subtitulo: string; arte: string | null; total: number };

/** Uma categoria por chave entre os produtos publicados, na ordem em que aparecem na vitrine. */
export function categoriasDaVitrine(produtos: Produto[]): CategoriaVitrine[] {
  const porChave = new Map<string, CategoriaVitrine>();
  for (const p of produtos) {
    const chave = chaveCategoria(p.categoria);
    if (!chave) continue;
    const existente = porChave.get(chave);
    if (existente) {
      existente.total += 1;
      continue;
    }
    const exata = CATEGORIAS_CONHECIDAS.find((k) => k.chave === chave);
    const c = exata ?? CATEGORIAS_CONHECIDAS.find((k) => k.apelidos.includes(chave));
    porChave.set(chave, { nome: exata?.nome ?? p.categoria.trim(), chave, subtitulo: c?.subtitulo ?? "", arte: c?.arte ?? null, total: 1 });
  }
  return [...porChave.values()].map((c) => (c.arte ? c : { ...c, subtitulo: `${c.total} ${c.total === 1 ? "produto" : "produtos"}` }));
}
