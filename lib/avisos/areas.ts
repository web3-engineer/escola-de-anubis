/** As áreas da Escola que podem acender uma bolinha no menu. */
export type Area = "/ritual" | "/balanca" | "/caminho" | "/forum" | "/mensagens" | "/recomendacoes" | "/biblioteca" | "/afiliados" | "/convites" | "/perfil" | "/igreja";
const AREAS: readonly Area[] = ["/ritual", "/balanca", "/caminho", "/forum", "/mensagens", "/recomendacoes", "/biblioteca", "/afiliados", "/convites", "/perfil", "/igreja"];

/** O que é da pessoa mora no perfil dela: estas páginas não têm item próprio na barra nem no menu ☰. */
export const DO_PERFIL = ["/selo", "/caminho", "/balanca"];
/** Destas, as que recebem avisos: a novidade acende o item do perfil. */
export const DO_PERFIL_COM_AVISO: Area[] = ["/caminho", "/balanca"];

/** Tudo o que a pessoa ainda não viu: o total do sino, quanto há em cada área e as páginas que apagam um aviso ao abrir. */
export type Pendencias = { total: number; areas: Partial<Record<Area, number>>; paginas: string[] };
export const SEM_PENDENCIAS: Pendencias = { total: 0, areas: {}, paginas: [] };

/** O caminho sem busca nem âncora: "/recomendacoes?produto=x" → "/recomendacoes". */
export const paginaDe = (href: string) => href.split(/[?#]/)[0]!;

/** Onde moram os vídeos do canal. */
export const PAGINA_AULAS = "/forum/aulas";
/** As mensagens têm a própria bolinha: não contam no sino nem aparecem na caixa de avisos. */
export const ehMensagem = (href: string | null) => href?.startsWith("/mensagens/") ?? false;

/** `videos`: vídeos novos do canal, que não são linhas da caixa de avisos. */
export function montarPendencias(hrefs: (string | null)[], videos: number): Pendencias {
  const areas: Pendencias["areas"] = {};
  const paginas = new Set<string>();
  const somar = (a: Area, n: number) => (areas[a] = (areas[a] ?? 0) + n);
  for (const h of hrefs) {
    if (!h) continue;
    const pagina = paginaDe(h);
    // Um comunicado mora na própria caixa: abrir a caixa não é o mesmo que tê-lo lido.
    if (pagina !== "/avisos") paginas.add(pagina);
    // As lives moram no Fórum.
    const area = pagina.startsWith("/live/") ? "/forum" : AREAS.find((a) => pagina === a || pagina.startsWith(`${a}/`));
    if (area) somar(area, 1);
  }
  if (videos > 0) {
    somar("/forum", videos);
    paginas.add(PAGINA_AULAS);
  }
  return { total: hrefs.filter((h) => !ehMensagem(h)).length + videos, areas, paginas: [...paginas] };
}
