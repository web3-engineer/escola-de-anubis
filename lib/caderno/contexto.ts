import { RAIZ_BIBLIOTECA, lerTexto, lerVerbete } from "@/lib/biblioteca/carregar";
import type { ContextoPagina } from "./tipos";

const VERBETE = /^\/biblioteca\/v\/([a-z0-9-]+)$/;
const LIVRO = /^\/biblioteca\/textos\/([a-z0-9-]+)$/;
const CAPITULO = /^\/biblioteca\/textos\/([a-z0-9-]+)\/(\d+)$/;

const tituloCurto = (t: string) => t.split(" (")[0]!;

/**
 * Traduz o caminho (e a âncora candidata) em contexto da página do caderno.
 * Só aceita caminhos da Biblioteca que existem; a âncora só vale se for daquele capítulo.
 */
export function resolverContexto(caminho: string, ancora: string | null, raiz = RAIZ_BIBLIOTECA): ContextoPagina | null {
  let m = VERBETE.exec(caminho);
  if (m) {
    const v = lerVerbete(m[1]!, raiz);
    return v && { tipo: "verbete", slug: v.slug, titulo: v.titulo, href: `/biblioteca/v/${v.slug}` };
  }
  m = LIVRO.exec(caminho);
  if (m) {
    const t = lerTexto(m[1]!, raiz);
    return t && { tipo: "livro", slug: t.obra, titulo: tituloCurto(t.titulo), href: `/biblioteca/textos/${t.obra}` };
  }
  m = CAPITULO.exec(caminho);
  if (m) {
    const t = lerTexto(m[1]!, raiz);
    const n = Number(m[2]);
    const c = t?.capitulos[n - 1];
    if (!t || !c || n < 1) return null;
    const base = `/biblioteca/textos/${t.obra}/${n}`;
    if (ancora && c.secoes.some((s) => s.ancora === ancora))
      return { tipo: "trecho", slug: t.obra, cap: n, ancora, titulo: `${tituloCurto(t.titulo)} ${ancora.replace("-", ":")}`, href: `${base}#${ancora}` };
    return { tipo: "capitulo", slug: t.obra, cap: n, titulo: `${tituloCurto(t.titulo)} · cap. ${n}`, href: base };
  }
  return null;
}
