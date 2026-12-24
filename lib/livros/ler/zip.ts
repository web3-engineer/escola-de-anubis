import { strFromU8, unzipSync } from "fflate";
import { FalhaLivro } from "../tipos";

export type Zip = { nomes: string[]; texto: (nome: string) => string | null };
const MAX_ABERTO = 80 * 1024 * 1024;

/** Abre só os arquivos de texto de um EPUB ou DOCX: as imagens nem são descompactadas. */
export function abrirZip(dados: Uint8Array): Zip {
  let total = 0;
  let arquivos: Record<string, Uint8Array>;
  try {
    arquivos = unzipSync(dados, {
      filter: (f) => {
        if (!/\.(xml|opf|ncx|x?html?)$/i.test(f.name)) return false;
        total += f.originalSize;
        if (total > MAX_ABERTO) throw new FalhaLivro("Este livro é grande demais. Divida em volumes e envie cada um.");
        return true;
      },
    });
  } catch (e) {
    if (e instanceof FalhaLivro) throw e;
    throw new FalhaLivro("Este arquivo está danificado ou não é um livro. Baixe de novo e tente outra vez.");
  }
  const semCaixa = new Map(Object.keys(arquivos).map((n) => [n.toLowerCase(), n]));
  return {
    nomes: Object.keys(arquivos),
    texto: (nome) => {
      const a = arquivos[nome] ?? arquivos[semCaixa.get(nome.toLowerCase()) ?? ""];
      return a ? strFromU8(a).replace(/^\ufeff/, "") : null;
    },
  };
}

export function xml(texto: string): Document {
  const p = new DOMParser();
  const d = p.parseFromString(texto, "application/xml");
  // Página mal fechada: o leitor de HTML perdoa.
  return d.getElementsByTagName("parsererror").length ? p.parseFromString(texto, "text/html") : d;
}
/** Elementos pelo nome, sem ligar para o prefixo (dc:title, opf:item). */
export const todos = (d: Document | Element, nome: string) => [...d.getElementsByTagName("*")].filter((e) => (e.localName || e.tagName).toLowerCase().replace(/^.*:/, "") === nome.toLowerCase());
