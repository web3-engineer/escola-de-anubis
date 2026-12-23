/** As áreas da Escola que podem acender uma bolinha no menu. */
export type Area = "/ritual" | "/balanca" | "/caminho" | "/forum" | "/loja" | "/biblioteca" | "/afiliados" | "/convites" | "/perfil" | "/igreja";
const AREAS: readonly Area[] = ["/ritual", "/balanca", "/caminho", "/forum", "/loja", "/biblioteca", "/afiliados", "/convites", "/perfil", "/igreja"];

/** Tudo o que a pessoa ainda não viu: o total do sino, quanto há em cada área e as páginas que apagam um aviso ao abrir. */
export type Pendencias = { total: number; areas: Partial<Record<Area, number>>; paginas: string[] };
export const SEM_PENDENCIAS: Pendencias = { total: 0, areas: {}, paginas: [] };

/** O caminho sem busca nem âncora: "/loja?produto=x" → "/loja". */
export const paginaDe = (href: string) => href.split(/[?#]/)[0]!;

/** `videos`: vídeos novos do canal, que moram no Fórum e não são linhas da caixa de avisos. */
export function montarPendencias(hrefs: (string | null)[], videos: number): Pendencias {
  const areas: Pendencias["areas"] = {};
  const paginas = new Set<string>();
  const somar = (a: Area, n: number) => (areas[a] = (areas[a] ?? 0) + n);
  for (const h of hrefs) {
    if (!h) continue;
    const pagina = paginaDe(h);
    // Um comunicado mora na própria caixa: abrir a caixa não é o mesmo que tê-lo lido.
    if (pagina !== "/avisos") paginas.add(pagina);
    const area = AREAS.find((a) => pagina === a || pagina.startsWith(`${a}/`));
    if (area) somar(area, 1);
  }
  if (videos > 0) {
    somar("/forum", videos);
    paginas.add("/forum");
  }
  return { total: hrefs.length + videos, areas, paginas: [...paginas] };
}
