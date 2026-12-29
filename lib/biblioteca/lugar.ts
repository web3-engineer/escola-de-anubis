const FICHA = /^\/biblioteca\/textos\/([a-z0-9-]+)$/;

/** O livro de um link para a ficha ("/biblioteca/textos/kybalion"), ou null se o link leva a outro lugar. */
export const livroDoLink = (href: string): string | null => FICHA.exec(href)?.[1] ?? null;

/** Quem vai estudar não quer o sumário: o link da ficha vira a página onde a pessoa parou, ou a primeira. */
export function lugarDeLeitura(href: string, parou: { cap: number; ancora: string } | null): string {
  if (!livroDoLink(href)) return href;
  return parou && parou.cap >= 1 ? `${href}/${parou.cap}#${parou.ancora}` : `${href}/1`;
}

/** O pedaço do livro (0 a 1) que um capítulo ocupa, ou que já foi lido. */
export type Faixa = { de: number; ate: number };
type Trecho = { ancora: string; traducao: string };
const letras = (secoes: Trecho[]) => secoes.reduce((n, s) => n + s.traducao.length, 0);

/** Onde o capítulo começa e termina dentro do livro, pelo tamanho do texto: um prefácio curto não vale o mesmo que o miolo. */
export function faixaDoCapitulo(capitulos: { secoes: Trecho[] }[], cap: number): Faixa {
  const tamanhos = capitulos.map((c) => letras(c.secoes));
  const total = tamanhos.reduce((a, b) => a + b, 0);
  if (!total) return { de: 0, ate: 0 };
  const antes = tamanhos.slice(0, cap - 1).reduce((a, b) => a + b, 0);
  return { de: antes / total, ate: (antes + (tamanhos[cap - 1] ?? 0)) / total };
}

/** Quanto do livro ficou para trás quando a pessoa está neste trecho. */
export function parteLida(faixa: Faixa, secoes: Trecho[], ancora: string): number {
  const i = secoes.findIndex((s) => s.ancora === ancora);
  const total = letras(secoes);
  return i > 0 && total ? faixa.de + (faixa.ate - faixa.de) * (letras(secoes.slice(0, i)) / total) : faixa.de;
}
