import { dividirParaTts } from "@/lib/voz/texto";
import { FalhaLivro, MAX_CAPITULOS, MAX_TEXTO, type CapituloBruto, type LivroBruto } from "./tipos";

/** Um capítulo cabe bem na tela (e na memória do celular) até este tamanho; maior, vira partes. */
const MAX_POR_CAPITULO = 45_000;
const MAX_PARAGRAFO = 1600;

/** Texto limpo: sem hífen invisível nem caracteres de controle; as quebras de linha dos versos ficam. */
export const limparTexto = (t: string) =>
  t.normalize("NFC").replace(/\r\n?/g, "\n").replace(/[\u00ad\u200b\u200e\u200f\ufeff]/g, "").replace(/[^\S\n]+/g, " ").replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "")
    .split("\n").map((l) => l.trim()).join("\n").replace(/\n{2,}/g, "\n").trim();
const linha = (t: string, max: number) => limparTexto(t).replace(/\n/g, " ").slice(0, max).trim();

function dividirParagrafo(p: string): string[] {
  if (p.length <= MAX_PARAGRAFO) return [p];
  if (!p.includes("\n")) return dividirParaTts(p, MAX_PARAGRAFO);
  const partes: string[] = [];
  for (const l of p.split("\n").flatMap((x) => (x.length > MAX_PARAGRAFO ? dividirParaTts(x, MAX_PARAGRAFO) : [x]))) {
    const u = partes.at(-1);
    if (u !== undefined && u.length + l.length < MAX_PARAGRAFO) partes[partes.length - 1] = `${u}\n${l}`;
    else partes.push(l);
  }
  return partes;
}

const COMECO = /\*{3} ?START OF TH(?:E|IS) PROJECT GUTENBERG/i;
const FIM = /\*{3} ?END OF TH(?:E|IS) PROJECT GUTENBERG/i;
/** Um arquivo salvo do Projeto Gutenberg traz avisos em inglês antes e depois da obra: fica só a obra. */
function soAObra(b: LivroBruto): LivroBruto {
  let capitulos = b.capitulos;
  const achar = (r: RegExp) => {
    for (const [c, { paragrafos }] of capitulos.entries()) {
      const p = paragrafos.findIndex((t) => r.test(t));
      if (p >= 0) return { c, p };
    }
    return null;
  };
  const fim = achar(FIM);
  if (fim) capitulos = capitulos.slice(0, fim.c + 1).map((x, i) => (i === fim.c ? { ...x, paragrafos: x.paragrafos.slice(0, fim.p) } : x));
  const comeco = achar(COMECO);
  if (comeco) capitulos = capitulos.slice(comeco.c).map((x, i) => (i ? x : { titulo: /gutenberg/i.test(x.titulo) ? "" : x.titulo, paragrafos: x.paragrafos.slice(comeco.p + 1) }));
  const nome = /^(?:The )?Project Gutenberg(?:'s| e-?book of) (.+?)(?:, by (.+))?$/i.exec(b.titulo.trim());
  return { ...b, capitulos, titulo: nome?.[1] ?? b.titulo, autor: b.autor || (nome?.[2] ?? "") };
}

/** Deixa qualquer livro lido de um arquivo na forma do leitor. Aplicar duas vezes dá no mesmo. */
export function arrumarLivro(bruto: LivroBruto): LivroBruto {
  const b = soAObra(bruto);
  const capitulos: CapituloBruto[] = [];
  let pendente = "";
  let total = 0;
  for (const c of b.capitulos) {
    const proprio = linha(c.titulo, 160);
    const paragrafos = c.paragrafos.map(limparTexto).filter(Boolean).flatMap(dividirParagrafo);
    // O título repetido no começo do texto não precisa aparecer de novo.
    if (proprio && paragrafos[0] && paragrafos[0].replace(/\s+/g, " ").toLowerCase() === proprio.toLowerCase()) paragrafos.shift();
    // "Parte I" sozinha, sem texto: entra no título do capítulo seguinte.
    if (!paragrafos.length) {
      if (proprio) pendente = [pendente, proprio].filter(Boolean).join(" · ");
      continue;
    }
    const titulo = linha([pendente, proprio].filter(Boolean).join(" · "), 200) || (capitulos.length ? `Parte ${capitulos.length + 1}` : "Início");
    pendente = "";
    let atual: string[] = [];
    let tamanho = 0;
    let parte = 1;
    const fechar = () => {
      if (atual.length) capitulos.push({ titulo: parte > 1 ? `${titulo} (${parte})` : titulo, paragrafos: atual });
      atual = [];
      tamanho = 0;
      parte++;
    };
    for (const p of paragrafos) {
      if (tamanho && tamanho + p.length > MAX_POR_CAPITULO) fechar();
      atual.push(p);
      tamanho += p.length;
      total += p.length;
    }
    fechar();
  }
  if (!capitulos.length) throw new FalhaLivro("Não achei texto neste arquivo.");
  if (total > MAX_TEXTO || capitulos.length > MAX_CAPITULOS) throw new FalhaLivro("Este livro é grande demais. Divida em volumes e envie cada um.");
  return { titulo: linha(b.titulo, 200) || "Livro sem título", autor: linha(b.autor, 160), idioma: /^[a-z]{2}/i.exec(b.idioma.trim())?.[0].toLowerCase() ?? adivinharIdioma(capitulos), capitulos };
}

const PISTAS: Record<string, RegExp> = {
  pt: /\b(não|uma|você|são|também|pelo|pela|então|isso|muito|ele|foi|com|dos)\b/gi,
  en: /\b(the|and|of|that|which|was|with|from|this|have|not|his)\b/gi,
  es: /\b(el|los|las|una|pero|muy|también|porque|del|con|está|ella)\b/gi,
  fr: /\b(le|les|des|une|est|dans|pour|qui|avec|pas|vous|nous)\b/gi,
};
/** Quando o arquivo não diz a língua, as palavras mais comuns dizem. */
export function adivinharIdioma(capitulos: CapituloBruto[]): string {
  let amostra = "";
  for (const c of capitulos) {
    amostra += ` ${c.paragrafos.slice(0, 30).join(" ")}`;
    if (amostra.length > 20_000) break;
  }
  const pontos = Object.entries(PISTAS).map(([l, r]) => ({ l, n: amostra.match(r)?.length ?? 0 })).sort((a, b) => b.n - a.n);
  return pontos[0]!.n ? pontos[0]!.l : "pt";
}

export const contarPalavras = (l: LivroBruto) => l.capitulos.reduce((s, c) => s + c.paragrafos.reduce((n, p) => n + (p.match(/\S+/g)?.length ?? 0), 0), 0);
