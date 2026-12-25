import type { Capitulo } from "./carregar";

/** Quanto do livro se lê sem conta: uns quinze minutos, e nunca mais de um terço. */
export const PALAVRAS_ABERTAS = 2500;
const palavras = (t: string) => t.split(/\s+/).filter(Boolean).length;

/** O começo do livro para quem recebeu o link: trechos inteiros, na ordem, e o capítulo em que a leitura para. */
export function amostra(capitulos: Capitulo[], teto = PALAVRAS_ABERTAS) {
  const total = capitulos.reduce((n, c) => n + c.secoes.reduce((m, s) => m + palavras(s.traducao), 0), 0);
  const limite = Math.min(teto, total / 3);
  const aberto: Capitulo[] = [];
  let lidas = 0;
  for (const c of capitulos) {
    const secoes = [];
    for (const s of c.secoes) {
      const n = palavras(s.traducao);
      if (lidas > 0 && lidas + n > limite) return { capitulos: secoes.length ? [...aberto, { ...c, secoes }] : aberto, para: c.n };
      lidas += n;
      secoes.push(s);
    }
    aberto.push({ ...c, secoes });
  }
  return { capitulos: aberto, para: capitulos.at(-1)?.n ?? 1 };
}
