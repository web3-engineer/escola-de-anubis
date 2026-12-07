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

type Conhecida = { chave: string; nome: string; subtitulo: string; arte: string };

const conhecida = (nome: string, subtitulo: string, arquivo: string): Conhecida => ({
  chave: chaveCategoria(nome),
  nome,
  subtitulo,
  arte: `/arte/cartoes/${arquivo}.webp`,
});

/** As categorias desenhadas no mockup da Loja, com arte e subtítulo próprios. */
export const CATEGORIAS_CONHECIDAS: Conhecida[] = [
  conhecida("Livros", "Obras e edições da Escola", "livros"),
  conhecida("Baralhos", "Tarôs e oráculos autorais", "baralhos"),
  conhecida("Amuletos", "Consagração e proteção", "amuletos"),
  conhecida("Cristais", "Pedras de poder e cura", "cristais"),
  conhecida("Incensos", "Ervas, resinas e defumações", "incensos"),
  conhecida("Elixires", "Óleos, essências e fórmulas", "elixires"),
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
    const c = CATEGORIAS_CONHECIDAS.find((k) => k.chave === chave);
    porChave.set(chave, { nome: c?.nome ?? p.categoria.trim(), chave, subtitulo: c?.subtitulo ?? "", arte: c?.arte ?? null, total: 1 });
  }
  return [...porChave.values()].map((c) => (c.arte ? c : { ...c, subtitulo: `${c.total} ${c.total === 1 ? "produto" : "produtos"}` }));
}
