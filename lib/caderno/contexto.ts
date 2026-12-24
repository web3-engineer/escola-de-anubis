import { RAIZ_BIBLIOTECA, lerTexto, lerVerbete } from "@/lib/biblioteca/carregar";
import type { Obra } from "@/lib/livros/obra";
import { rotuloAncora } from "@/lib/livros/tipos";
import type { ContextoPagina } from "./tipos";

const VERBETE = /^\/biblioteca\/v\/([a-z0-9-]+)$/;
const LIVRO = /^\/biblioteca\/textos\/([a-z0-9-]+)$/;
const CAPITULO = /^\/biblioteca\/textos\/([a-z0-9-]+)\/(\d+)$/;

const tituloCurto = (t: string) => t.split(" (")[0]!;

type Livro = Pick<Obra, "obra" | "titulo" | "capitulos">;

/** O livro de um caminho da Biblioteca ("/biblioteca/textos/kybalion/3" → "kybalion"), ou null. */
export const obraDoCaminho = (caminho: string): string | null => (LIVRO.exec(caminho) ?? CAPITULO.exec(caminho))?.[1] ?? null;

/** O contexto de uma página escrita num livro: a ficha, o capítulo ou o trecho. A âncora só vale se for daquele capítulo. */
export function contextoDoLivro(t: Livro, caminho: string, ancora: string | null): ContextoPagina | null {
  const titulo = tituloCurto(t.titulo);
  const ficha = `/biblioteca/textos/${t.obra}`;
  if (LIVRO.test(caminho)) return { tipo: "livro", slug: t.obra, titulo, href: ficha };
  const n = Number(CAPITULO.exec(caminho)?.[2]);
  const c = t.capitulos[n - 1];
  if (!c || n < 1) return null;
  const base = `${ficha}/${n}`;
  if (ancora && c.secoes.some((s) => s.ancora === ancora)) {
    const lugar = rotuloAncora(ancora);
    return { tipo: "trecho", slug: t.obra, cap: n, ancora, titulo: lugar.startsWith("§") ? `${titulo} · cap. ${n}, ${lugar}` : `${titulo} ${lugar}`, href: `${base}#${ancora}` };
  }
  return { tipo: "capitulo", slug: t.obra, cap: n, titulo: `${titulo} · cap. ${n}`, href: base };
}

/**
 * Traduz o caminho (e a âncora candidata) em contexto da página do caderno, para o que é da Escola.
 * Só aceita caminhos da Biblioteca que existem.
 */
export function resolverContexto(caminho: string, ancora: string | null, raiz = RAIZ_BIBLIOTECA): ContextoPagina | null {
  const m = VERBETE.exec(caminho);
  if (m) {
    const v = lerVerbete(m[1]!, raiz);
    return v && { tipo: "verbete", slug: v.slug, titulo: v.titulo, href: `/biblioteca/v/${v.slug}` };
  }
  const obra = obraDoCaminho(caminho);
  const t = obra ? lerTexto(obra, raiz) : null;
  return t && contextoDoLivro(t, caminho, ancora);
}
