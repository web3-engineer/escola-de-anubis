import type { CapituloBruto, LivroBruto } from "../tipos";
import { FalhaLivro } from "../tipos";
import { TITULO } from "./txt";

export type Pedaco = { texto: string; x: number; y: number; largura: number; corpo: number };
export type LinhaPdf = { texto: string; x: number; fim: number; y: number; corpo: number };

/** Junta os pedaços soltos de uma página em linhas, de cima para baixo. */
export function linhasDaPagina(pedacos: Pedaco[]): LinhaPdf[] {
  const linhas: (LinhaPdf & { partes: Pedaco[] })[] = [];
  for (const p of pedacos) {
    if (!p.texto) continue;
    const l = linhas.at(-1);
    // O PDF já vem na ordem de leitura: linha nova é quando a altura muda.
    if (l && Math.abs(l.y - p.y) <= Math.max(2, l.corpo * 0.45)) l.partes.push(p);
    else linhas.push({ texto: "", x: p.x, fim: p.x, y: p.y, corpo: p.corpo, partes: [p] });
  }
  return linhas.map(({ partes, y }) => {
    let texto = "";
    let fim = partes[0]!.x;
    for (const p of partes) {
      if (texto && !/\s$/.test(texto) && !/^\s/.test(p.texto) && p.x - fim > p.corpo * 0.15) texto += " ";
      texto += p.texto;
      fim = p.x + p.largura;
    }
    const cheios = partes.filter((p) => p.texto.trim());
    return { texto: texto.replace(/\s+/g, " ").trim(), x: (cheios[0] ?? partes[0]!).x, fim, y, corpo: Math.max(...(cheios.length ? cheios : partes).map((p) => p.corpo)) };
  }).filter((l) => l.texto);
}

const mediana = (n: number[]) => [...n].sort((a, b) => a - b)[Math.floor(n.length / 2)] ?? 0;
const semNumero = (t: string) => t.replace(/\d+/g, "#").toLowerCase().trim();

/** Cabeçalho, rodapé e número de página se repetem no alto e no pé das páginas: saem. */
export function semRepetidos(paginas: LinhaPdf[][]): LinhaPdf[][] {
  const conta = new Map<string, number>();
  const bordas = (p: LinhaPdf[]) => new Set([...p.slice(0, 2), ...p.slice(-2)]);
  for (const p of paginas) for (const t of new Set([...bordas(p)].map((l) => semNumero(l.texto)))) conta.set(t, (conta.get(t) ?? 0) + 1);
  const limite = Math.max(3, paginas.length * 0.12);
  return paginas.map((p) => {
    const b = bordas(p);
    return p.filter((l) => !b.has(l) || !(/^[\divxlc\s.\-–—|]{1,9}$/i.test(l.texto) || (conta.get(semNumero(l.texto)) ?? 0) >= limite));
  });
}

/** A margem: o começo de linha mais à esquerda que se repete (o recuo dos parágrafos fica à direita dela). */
function margem(linhas: LinhaPdf[]): number {
  const conta = new Map<number, number>();
  for (const l of linhas) conta.set(Math.round(l.x), (conta.get(Math.round(l.x)) ?? 0) + 1);
  return Math.min(...[...conta].filter(([, n]) => n >= linhas.length * 0.15).map(([x]) => x), Infinity);
}

type Paragrafo = { texto: string; pagina: number; titulo: boolean };
/** Junta as linhas em parágrafos: recuo, espaço maior ou linha anterior curta abrem outro. */
export function paragrafosDe(paginas: LinhaPdf[][]): Paragrafo[] {
  const todas = paginas.flat();
  const corpo = mediana(todas.map((l) => l.corpo));
  const larguraDoLivro = todas.map((l) => l.fim).sort((a, b) => a - b)[Math.floor(todas.length * 0.95)] ?? 0;
  const saida: Paragrafo[] = [];
  let anterior: LinhaPdf | null = null;
  let corrente: (Paragrafo & { grande: boolean }) | null = null;
  paginas.forEach((linhas, n) => {
    const esquerda = margem(linhas);
    // Página com poucas linhas não mostra a própria largura: vale a do livro.
    const direita = Math.max(linhas.length < 6 ? larguraDoLivro : 0, ...linhas.map((l) => l.fim));
    const saltos = linhas.slice(1).map((l, i) => Math.abs(linhas[i]!.y - l.y)).filter((s) => s > 0);
    const salto = mediana(saltos) || corpo * 1.3;
    linhas.forEach((l, i) => {
      const grande = l.corpo > corpo * 1.18 && l.texto.length < 120;
      const titulo = grande || (l.texto.length < 90 && TITULO.test(l.texto));
      const mesmaPagina = i > 0 && anterior;
      const curta = anterior ? anterior.fim < direita - (direita - esquerda) * 0.18 : true;
      const terminou = corrente ? /[.!?:;…"”»)]$/.test(corrente.texto) : true;
      const novo =
        !corrente || titulo !== corrente.titulo || (titulo && grande !== corrente.grande) ||
        (!titulo && (mesmaPagina ? Math.abs(anterior!.y - l.y) > salto * 1.45 || (l.x > esquerda + corpo * 0.8 && terminou) || (curta && terminou) : terminou && (curta || l.x > esquerda + corpo * 0.8)));
      if (novo) {
        corrente = { texto: l.texto, pagina: n, titulo, grande };
        saida.push(corrente);
      }
      else if (corrente) {
        const c: Paragrafo = corrente;
        // Palavra partida no fim da linha volta a ser uma só.
        c.texto = /\p{L}[-\u2010\u00ad]$/u.test(c.texto) && /^\p{Ll}/u.test(l.texto) ? c.texto.replace(/[-\u2010\u00ad]$/, "") + l.texto : `${c.texto} ${l.texto}`;
      }
      anterior = l;
    });
  });
  return saida.map(({ texto, pagina, titulo }) => ({ texto, pagina, titulo }));
}

/** Capítulos pelos marcadores do PDF; sem eles, pelos títulos; sem títulos, de vinte em vinte páginas. */
export function capitulosDe(paragrafos: Paragrafo[], marcas: { titulo: string; pagina: number }[]): CapituloBruto[] {
  const capitulos: CapituloBruto[] = [];
  const titulos = paragrafos.filter((p) => p.titulo).length;
  const porTitulo = marcas.length < 2 && titulos >= 2 && titulos <= Math.max(12, paragrafos.length / 4);
  const fila = marcas.length >= 2 ? [...marcas].sort((a, b) => a.pagina - b.pagina) : [];
  let bloco = -1;
  for (const p of paragrafos) {
    while (fila.length && fila[0]!.pagina <= p.pagina) capitulos.push({ titulo: fila.shift()!.titulo, paragrafos: [] });
    if (marcas.length < 2 && !porTitulo && Math.floor(p.pagina / 20) !== bloco) {
      bloco = Math.floor(p.pagina / 20);
      capitulos.push({ titulo: `A partir da página ${bloco * 20 + 1}`, paragrafos: [] });
    }
    if (porTitulo && p.titulo) {
      capitulos.push({ titulo: p.texto, paragrafos: [] });
      continue;
    }
    if (!capitulos.length) capitulos.push({ titulo: "", paragrafos: [] });
    capitulos.at(-1)!.paragrafos.push(p.texto);
  }
  return capitulos;
}

type Marca = { title: string; dest: string | unknown[] | null; items: Marca[] };

export async function lerPdf(dados: Uint8Array, aoAndar: (parte: number) => void): Promise<LivroBruto> {
  // A edição "legacy" abre também em celulares com o navegador mais antigo.
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc ||= new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
  const tarefa = pdfjs.getDocument({ data: dados, disableFontFace: true });
  let doc: Awaited<typeof tarefa.promise>;
  try {
    doc = await tarefa.promise;
  } catch (e) {
    throw new FalhaLivro((e as Error)?.name === "PasswordException" ? "Este PDF tem senha. Salve uma cópia sem senha e envie de novo." : "Este PDF está danificado. Baixe de novo e tente outra vez.");
  }
  try {
    const paginas: LinhaPdf[][] = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const pagina = await doc.getPage(n);
      const c = await pagina.getTextContent();
      paginas.push(linhasDaPagina(c.items.flatMap((i) => ("str" in i ? [{ texto: i.str, x: i.transform[4] as number, y: i.transform[5] as number, largura: i.width, corpo: Math.hypot(i.transform[2] as number, i.transform[3] as number) || i.height }] : []))));
      pagina.cleanup();
      aoAndar(n / doc.numPages);
    }
    const letras = paginas.flat().reduce((s, l) => s + l.texto.length, 0);
    if (letras < Math.max(200, doc.numPages * 25)) throw new FalhaLivro("Este PDF é feito de fotos das páginas, sem texto dentro. Procure uma versão com texto (EPUB é a melhor).");
    const marcas: { titulo: string; pagina: number }[] = [];
    for (const m of ((await doc.getOutline().catch(() => null)) ?? []) as Marca[]) {
      try {
        const destino = typeof m.dest === "string" ? await doc.getDestination(m.dest) : m.dest;
        const ref = destino?.[0];
        if (ref && typeof ref === "object") marcas.push({ titulo: m.title, pagina: await doc.getPageIndex(ref as Parameters<typeof doc.getPageIndex>[0]) });
      } catch { /* marcador sem destino: pula */ }
    }
    const info = ((await doc.getMetadata().catch(() => null))?.info ?? {}) as { Title?: string; Author?: string; Language?: string };
    return { titulo: info.Title ?? "", autor: info.Author ?? "", idioma: info.Language ?? "", capitulos: capitulosDe(paragrafosDe(semRepetidos(paginas)), marcas) };
  } finally {
    void tarefa.destroy();
  }
}
