/** Transforma uma página XHTML em blocos de texto, na ordem, com os ids por onde o sumário aponta. */
export type Bloco = { texto: string; titulo: number; ids: string[] };

const BLOCOS = new Set("address article aside blockquote body center dd div dl dt fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hr li main ol p pre section table tbody td tfoot th thead tr ul".split(" "));
const FORA = new Set("script style head nav svg math img audio video object iframe template".split(" "));
const nome = (e: Element) => (e.localName || e.tagName).toLowerCase().replace(/^.*:/, "");

function ignorar(e: Element): boolean {
  if (FORA.has(nome(e)) || e.hasAttribute("hidden")) return true;
  const id = e.getAttribute("id") ?? "";
  // Avisos do acervo livre, número de página impressa e chamada de nota não são texto do livro.
  if (id === "pg-header" || id === "pg-footer" || id === "pg-machine-header") return true;
  if (/(^|\s)(pagenum|pageno|page-number|pagebreak)(\s|$)/i.test(e.getAttribute("class") ?? "")) return true;
  return /\b(noteref|pagebreak)\b/.test(e.getAttribute("epub:type") ?? "");
}

export function blocosDe(raiz: Element): Bloco[] {
  const saida: Bloco[] = [];
  let texto = "";
  let ids: string[] = [];
  const soltar = (titulo = 0) => {
    const t = texto.replace(/[^\S\n]*\n[^\S\n]*/g, "\n").trim();
    texto = "";
    if (!t) return;
    saida.push({ texto: t, titulo, ids });
    ids = [];
  };
  const andar = (no: Node, titulo: number, pre: boolean) => {
    if (no.nodeType === 3 || no.nodeType === 4) {
      texto += pre ? (no.nodeValue ?? "") : (no.nodeValue ?? "").replace(/\s+/g, " ");
      return;
    }
    if (no.nodeType !== 1) return;
    const e = no as Element;
    const n = nome(e);
    if (ignorar(e)) return;
    if (n === "br") return void (texto += "\n");
    const bloco = BLOCOS.has(n);
    const t = /^h[1-6]$/.test(n) ? Number(n[1]) : titulo;
    if (bloco) soltar(titulo);
    const id = e.getAttribute("id") ?? (n === "a" ? e.getAttribute("name") : null);
    if (id) ids.push(id);
    e.childNodes.forEach((f) => andar(f, t, pre || n === "pre"));
    if (bloco) soltar(t);
    else if (n === "td" || n === "th") texto += " ";
  };
  andar(raiz, 0, false);
  soltar();
  // Um id depois do último texto ainda marca o fim da página: fica no último bloco.
  if (ids.length && saida.length) saida.at(-1)!.ids.push(...ids);
  return saida;
}
