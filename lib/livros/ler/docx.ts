import { FalhaLivro, type CapituloBruto, type LivroBruto } from "../tipos";
import { abrirZip, todos, xml } from "./zip";

const nome = (e: Element) => (e.localName || e.tagName).replace(/^.*:/, "");

/** Documento do Word: cada parágrafo, com os títulos abrindo capítulos. */
export function lerDocx(dados: Uint8Array): LivroBruto {
  const z = abrirZip(dados);
  const corpo = z.texto("word/document.xml");
  if (!corpo) throw new FalhaLivro("Este arquivo não é um documento do Word válido.");
  const capitulos: CapituloBruto[] = [];
  for (const p of todos(xml(corpo), "p")) {
    let texto = "";
    let estilo = "";
    for (const e of p.getElementsByTagName("*")) {
      const n = nome(e);
      if (n === "t") texto += e.textContent ?? "";
      else if (n === "tab") texto += " ";
      else if (n === "br" || n === "cr") texto += "\n";
      else if (n === "pStyle") estilo = e.getAttribute("w:val") ?? "";
    }
    if (!texto.trim()) continue;
    if (/^(heading|t[ií]?tulo|title)\s*[12]?$/i.test(estilo)) capitulos.push({ titulo: texto, paragrafos: [] });
    else {
      if (!capitulos.length) capitulos.push({ titulo: "", paragrafos: [] });
      capitulos.at(-1)!.paragrafos.push(texto);
    }
  }
  const nucleo = z.texto("docProps/core.xml");
  const meta = (n: string) => (nucleo ? (todos(xml(nucleo), n)[0]?.textContent ?? "") : "");
  return { titulo: meta("title"), autor: meta("creator"), idioma: "", capitulos };
}
