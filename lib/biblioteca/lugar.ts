const FICHA = /^\/biblioteca\/textos\/([a-z0-9-]+)$/;

/** O livro de um link para a ficha ("/biblioteca/textos/kybalion"), ou null se o link leva a outro lugar. */
export const livroDoLink = (href: string): string | null => FICHA.exec(href)?.[1] ?? null;

/** Quem vai estudar não quer o sumário: o link da ficha vira a página onde a pessoa parou, ou a primeira. */
export function lugarDeLeitura(href: string, parou: { cap: number; ancora: string } | null): string {
  if (!livroDoLink(href)) return href;
  return parou && parou.cap >= 1 ? `${href}/${parou.cap}#${parou.ancora}` : `${href}/1`;
}
