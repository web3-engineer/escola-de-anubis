import type { CapituloBruto, LivroBruto } from "../tipos";

/** "CAPÍTULO IV", "Livro 2 - A queda", "PREFÁCIO": uma linha curta que abre um capítulo. */
export const TITULO = /^(?:(?:cap[ií]tulo|chapter|livro|book|parte|part|canto|se[cç][aã]o|section|tratado|carta|discurso|lição|lesson)\s+(?:[ivxlcdm]+|\d+|[a-zçãéêíóú]+)\b.{0,90}|(?:pref[aá]cio|preface|introdu[cç][aã]o|introduction|pr[oó]logo|prologue|ep[ií]logo|epilogue|conclus[aã]o|conclusion|ap[eê]ndice.{0,40}|appendix.{0,40}|posf[aá]cio|dedicat[oó]ria))\s*[.:]?$/i;

export function decodificar(dados: Uint8Array): string {
  if (dados[0] === 0xff && dados[1] === 0xfe) return new TextDecoder("utf-16le").decode(dados);
  if (dados[0] === 0xfe && dados[1] === 0xff) return new TextDecoder("utf-16be").decode(dados);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(dados);
  } catch {
    // Arquivos antigos do Windows.
    return new TextDecoder("windows-1252").decode(dados);
  }
}

/** Texto simples: parágrafos separados por linha em branco (ou um por linha). */
export function lerTxt(dados: Uint8Array): LivroBruto {
  const bruto = decodificar(dados).replace(/\r\n?/g, "\n");
  const inicio = /\*\*\* ?START OF TH(?:E|IS) PROJECT GUTENBERG[^\n]*\n/i.exec(bruto);
  const fim = /\*\*\* ?END OF TH(?:E|IS) PROJECT GUTENBERG/i.exec(bruto);
  const texto = bruto.slice(inicio ? inicio.index + inicio[0].length : 0, fim?.index ?? undefined);
  const comBrancos = /\n[^\S\n]*\n/.test(texto);
  const partes = (comBrancos ? texto.split(/\n(?:[^\S\n]*\n)+/) : texto.split("\n")).filter((p) => p.trim());
  const capitulos: CapituloBruto[] = [];
  for (const p of partes) {
    const linhas = p.trim().split("\n").map((l) => l.trim());
    if (linhas.length <= 2 && TITULO.test(linhas[0]!)) {
      capitulos.push({ titulo: linhas.join(" "), paragrafos: [] });
      continue;
    }
    if (!capitulos.length) capitulos.push({ titulo: "", paragrafos: [] });
    // Linhas compridas foram quebradas só para caber na página; curtas são versos.
    const media = linhas.reduce((s, l) => s + l.length, 0) / linhas.length;
    capitulos.at(-1)!.paragrafos.push(linhas.join(media > 48 ? " " : "\n"));
  }
  return { titulo: "", autor: "", idioma: "", capitulos };
}
