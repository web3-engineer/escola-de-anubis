/** Limpeza e segmentação dos originais em inglês (fora do app: usado pelos scripts de tradução). Sem aliases: roda no Node direto. */

export function tirarGutenberg(txt: string): string {
  const ini = txt.search(/\*\*\* ?START OF (THE|THIS) PROJECT GUTENBERG[^\n]*\*\*\*/i);
  const fim = txt.search(/\*\*\* ?END OF (THE|THIS) PROJECT GUTENBERG/i);
  if (ini < 0) return txt.trim();
  const corpo = txt.slice(txt.indexOf("\n", ini) + 1, fim > ini ? fim : undefined);
  return corpo.trim();
}

/** "transmuta-\ntion" → "transmutation" (hifenização de fim de linha do OCR/scan). */
export const juntarHifenizacao = (txt: string) => txt.replace(/([A-Za-zÀ-ÿ])-\n\s*([a-zà-ÿ])/g, "$1$2");

/** Parágrafos: linha em branco separa; quebra simples vira espaço; número de página solto sai. */
export const paragrafos = (txt: string) =>
  txt
    .replace(/\r/g, "")
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s*\n\s*/g, " ").replace(/\s+/g, " ").trim())
    .filter((p) => p && !/^\[?\d{1,4}\]?$/.test(p));

export function romano(n: number): string {
  const t: [number, string][] = [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
  let r = "";
  for (const [v, s] of t)
    while (n >= v) {
      r += s;
      n -= v;
    }
  return r;
}

export type CapituloBruto = { titulo: string; secoes: { ancora: string; original: string }[] };

/**
 * Texto limpo com marcadores de capítulo `### Título` (ou `### [2.III] Título` para fixar o prefixo da âncora) →
 * capítulos com âncoras `<prefixo>-<n>`. Parágrafo que começa com `[nota N]` vira a seção `nota-N` (nota do autor).
 */
export function segmentar(txt: string): CapituloBruto[] {
  const caps: CapituloBruto[] = [];
  for (const bloco of txt.split(/^### /m).slice(1)) {
    const [linha, ...resto] = bloco.split("\n");
    const m = /^\[([^\]]+)\]\s*(.*)$/.exec(linha!.trim());
    const prefixo = m ? m[1]! : romano(caps.length + 1);
    const titulo = (m ? m[2]! : linha!).trim();
    let n = 0;
    const secoes = paragrafos(resto.join("\n")).map((p) => {
      const nota = /^\[nota (\d+)\]\s*/.exec(p);
      return nota ? { ancora: `nota-${nota[1]}`, original: p.slice(nota[0].length) } : { ancora: `${prefixo}-${++n}`, original: p };
    });
    caps.push({ titulo, secoes });
  }
  return caps;
}
