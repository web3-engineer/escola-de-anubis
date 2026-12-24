import { FalhaLivro, type CapituloBruto, type LivroBruto } from "../tipos";
import { blocosDe } from "./blocos";
import { abrirZip, todos, xml, type Zip } from "./zip";

/** "OEBPS/texto/" + "../cap1.xhtml" → "OEBPS/cap1.xhtml". */
export function juntarCaminho(pasta: string, href: string): string {
  let limpo = href;
  try { limpo = decodeURIComponent(href); } catch { /* fica como veio */ }
  const partes: string[] = [];
  for (const p of (limpo.startsWith("/") ? limpo : pasta + limpo).split("/")) {
    if (p === "..") partes.pop();
    else if (p && p !== ".") partes.push(p);
  }
  return partes.join("/");
}
const pastaDe = (c: string) => c.slice(0, c.lastIndexOf("/") + 1);
const espacos = (t: string | null | undefined) => (t ?? "").replace(/\s+/g, " ").trim();

const SO_NUMERO = /^(?:(?:cap[ií]tulo|chapter|livro|book|parte|part|canto|chapitre|cap[ií]tolo)\s+)?(?:[ivxlcdm]+|\d+)[.:]?$/i;
/** O leitor já mostra o sumário: a página de índice do livro é repetida. */
const INDICE = /^(?:table of contents|contents|sum[aá]rio|[ií]ndice|conte[uú]do|table des mati[eè]res|indice)[.:]?$/i;

type Entrada = { arquivo: string; id: string; titulo: string };

/** O sumário do próprio livro: o novo (nav) ou o antigo (ncx). */
function sumario(z: Zip, nav: string | null, ncx: string | null): Entrada[] {
  const ler = (base: string, href: string | null, titulo: string): Entrada[] => {
    if (!href || !titulo) return [];
    const [arquivo = "", id = ""] = href.split("#");
    return [{ arquivo: arquivo ? juntarCaminho(pastaDe(base), arquivo) : base, id: decodeURIComponent(id), titulo }];
  };
  const textoNav = nav && z.texto(nav);
  if (nav && textoNav) {
    const navs = todos(xml(textoNav), "nav");
    const alvo = navs.find((n) => /\btoc\b/.test(n.getAttribute("epub:type") ?? "")) ?? navs[0];
    const l = alvo ? todos(alvo, "a").flatMap((a) => ler(nav, a.getAttribute("href"), espacos(a.textContent))) : [];
    if (l.length) return l;
  }
  const textoNcx = ncx && z.texto(ncx);
  if (!ncx || !textoNcx) return [];
  return todos(xml(textoNcx), "navPoint").flatMap((p) => {
    const filho = (n: string) => [...p.children].find((c) => c.localName.toLowerCase() === n);
    return ler(ncx, filho("content")?.getAttribute("src") ?? null, espacos(filho("navlabel")?.textContent));
  });
}

export function lerEpub(dados: Uint8Array): LivroBruto {
  const z = abrirZip(dados);
  const cifrado = z.texto("META-INF/encryption.xml");
  // Fonte embaralhada também aparece aqui; livro protegido cifra as próprias páginas.
  if (cifrado && todos(xml(cifrado), "CipherReference").some((c) => /\.x?html?$/i.test(c.getAttribute("URI") ?? "")))
    throw new FalhaLivro("Este livro tem proteção contra cópia e só abre no aplicativo onde foi comprado.");
  const recipiente = z.texto("META-INF/container.xml");
  const caminhoOpf = (recipiente && todos(xml(recipiente), "rootfile")[0]?.getAttribute("full-path")) || z.nomes.find((n) => /\.opf$/i.test(n));
  const textoOpf = caminhoOpf ? z.texto(caminhoOpf) : null;
  if (!caminhoOpf || !textoOpf) throw new FalhaLivro("Este arquivo não é um EPUB válido.");
  const opf = xml(textoOpf);
  const pasta = pastaDe(caminhoOpf);
  const itens = new Map(todos(opf, "item").map((i) => [i.getAttribute("id") ?? "", { caminho: juntarCaminho(pasta, i.getAttribute("href") ?? ""), tipo: i.getAttribute("media-type") ?? "", nav: /\bnav\b/.test(i.getAttribute("properties") ?? "") }]));
  const nav = [...itens.values()].find((i) => i.nav)?.caminho ?? null;
  const ncx = [...itens.values()].find((i) => i.tipo === "application/x-dtbncx+xml")?.caminho ?? null;
  const guia = sumario(z, nav, ncx);
  const lombada = todos(opf, "itemref").filter((r) => r.getAttribute("linear") !== "no").map((r) => itens.get(r.getAttribute("idref") ?? "")?.caminho).filter((c): c is string => !!c && c !== nav);

  const capitulos: CapituloBruto[] = [];
  const abrir = (titulo: string) => void capitulos.push({ titulo, paragrafos: [] });
  for (const arquivo of lombada) {
    const pagina = z.texto(arquivo);
    if (!pagina) continue;
    const d = xml(pagina);
    const blocos = blocosDe(todos(d, "body")[0] ?? d.documentElement);
    const daqui = guia.filter((g) => g.arquivo === arquivo);
    const usados = new Set<Entrada>();
    blocos.forEach((b, i) => {
      const marcas = daqui.filter((g) => !usados.has(g) && (g.id ? b.ids.includes(g.id) : i === 0));
      marcas.forEach((m) => usados.add(m));
      if (marcas.length) marcas.forEach((m) => abrir(m.titulo));
      else if (!guia.length && b.titulo > 0 && b.titulo <= 2) return abrir(espacos(b.texto));
      if (!capitulos.length) abrir("");
      const c = capitulos.at(-1)!;
      // "Capítulo I" e, na linha de baixo, o nome dele: um título só.
      if (b.titulo && c.paragrafos.length <= 1 && SO_NUMERO.test(c.titulo) && !SO_NUMERO.test(espacos(b.texto)) && (!c.paragrafos.length || espacos(c.paragrafos[0]).toLowerCase() === c.titulo.toLowerCase())) {
        c.titulo = `${c.titulo.replace(/[.:]$/, "")} · ${espacos(b.texto)}`;
        c.paragrafos = [];
        return;
      }
      c.paragrafos.push(b.texto);
    });
  }
  const meta = (n: string) => espacos(todos(opf, n)[0]?.textContent);
  return { titulo: meta("title"), autor: todos(opf, "creator").map((c) => espacos(c.textContent)).filter(Boolean).slice(0, 3).join(", "), idioma: meta("language"), capitulos: capitulos.filter((c) => !INDICE.test(c.titulo)) };
}
