export type Fonte = { rotulo: string; /** O site, ou a Biblioteca da Escola. */ lugar: string; href: string; fora: boolean };

const BIBLIOTECA = "Biblioteca da Escola";

/** As fontes que a resposta citou, na ordem em que aparecem, sem repetir. `links`: os endereços que vieram da busca. */
export function fontesDoTexto(texto: string, links: string[], verbetes: Record<string, string>): Fonte[] {
  const permitidas = new Set(links);
  const fontes = new Map<string, Fonte>();
  for (const m of texto.matchAll(/\[\[([a-z0-9-]+)(?:\|[^\]]+)?\]\]|\[([^\]\n]+)\]\(([^)\s]+)\)/g)) {
    const [, slug, rotulo, url] = m;
    const href = slug ? `/biblioteca/v/${slug}` : url!;
    if (fontes.has(href)) continue;
    if (slug) {
      if (verbetes[slug]) fontes.set(href, { rotulo: verbetes[slug], lugar: BIBLIOTECA, href, fora: false });
    } else if (href.startsWith("/biblioteca/")) fontes.set(href, { rotulo: limpo(rotulo!), lugar: BIBLIOTECA, href, fora: false });
    else if (permitidas.has(href) && URL.canParse(href)) fontes.set(href, { rotulo: limpo(rotulo!), lugar: new URL(href).hostname.replace(/^www\./, ""), href, fora: true });
  }
  return [...fontes.values()];
}

const limpo = (s: string) => s.replace(/[*_`]/g, "").trim();
