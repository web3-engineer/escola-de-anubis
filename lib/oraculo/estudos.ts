/** Um estudo publicado, com o que Anúbis precisa para ensinar a partir dele e citar sem inventar. */
export type Estudo = { titulo: string; autores: string[]; ano: number | null; revista: string | null; url: string; resumo: string | null; citacoes: number | null };
type Busca = (consulta: string, sinal: AbortSignal) => Promise<Estudo[]>;

const ESPERA_MS = 9000;
const PACIENCIA_MS = 3000;
const POR_BASE = 6;
const MAX_RESUMO = 1400;

const NOMES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const limpo = (v: unknown): string =>
  typeof v !== "string" ? "" : v
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (todo, e: string) => {
      const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : e.startsWith("#") ? Number(e.slice(1)) : NaN;
      return Number.isInteger(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : (NOMES[e.toLowerCase()] ?? todo);
    })
    .replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
const cortar = (s: string) => (s.length > MAX_RESUMO ? `${s.slice(0, MAX_RESUMO - 1)}…` : s);
const ano = (v: unknown) => { const n = Number(v); return Number.isInteger(n) && n > 1000 ? n : null; };
/** O DOI sem o prefixo, em minúsculas: a chave para juntar o mesmo estudo vindo de bases diferentes. */
const doiDe = (v: unknown) => (typeof v === "string" && /^(https?:\/\/(dx\.)?doi\.org\/)?10\.\d{4,9}\/\S+$/i.test(v.trim()) ? v.trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, "").toLowerCase() : null);
const linkDoi = (doi: string) => `https://doi.org/${encodeURI(doi).replace(/[()]/g, (c) => (c === "(" ? "%28" : "%29"))}`;
/** Só endereço seguro, sem parênteses (que quebrariam o link em Markdown). */
const linkWeb = (v: unknown) => (typeof v === "string" && /^https:\/\/[^\s<>"()]+$/.test(v) ? v : null);

/* eslint-disable @typescript-eslint/no-explicit-any -- respostas externas: cada campo é conferido ao ler */
const lista = (v: any): any[] => (Array.isArray(v) ? v : []);
/** Só os itens que são objetos: a resposta vem de fora e pode trazer qualquer coisa. */
const itens = (v: any): any[] => lista(v).filter((x) => x && typeof x === "object");
const montar = (e: { titulo: unknown; autores: unknown[]; ano: unknown; revista: unknown; doi: unknown; web?: unknown; resumo: unknown; citacoes?: unknown }): Estudo[] => {
  const doi = doiDe(e.doi);
  const url = doi ? linkDoi(doi) : linkWeb(e.web);
  const titulo = limpo(e.titulo);
  if (!url || !titulo) return [];
  return [{ titulo, autores: e.autores.map(limpo).filter(Boolean).slice(0, 4), ano: ano(e.ano), revista: limpo(e.revista) || null, url, resumo: cortar(limpo(e.resumo)) || null, citacoes: typeof e.citacoes === "number" ? e.citacoes : null }];
};

/** O OpenAlex guarda o resumo como índice invertido: palavra → posições. */
export function resumoInvertido(indice: unknown): string {
  if (!indice || typeof indice !== "object") return "";
  const palavras: string[] = [];
  for (const [p, onde] of Object.entries(indice)) for (const i of lista(onde)) if (Number.isInteger(i) && i >= 0 && i < 5000) palavras[i] = p;
  return palavras.filter(Boolean).join(" ");
}

export const lerOpenAlex = (j: any) => itens(j?.results).filter((w) => !w?.is_retracted).flatMap((w) => montar({ titulo: w.title, autores: lista(w.authorships).map((a) => a?.author?.display_name), ano: w.publication_year, revista: w.primary_location?.source?.display_name, doi: w.doi, web: w.primary_location?.landing_page_url, resumo: resumoInvertido(w.abstract_inverted_index), citacoes: w.cited_by_count }));
export const lerEuropePmc = (j: any) => itens(j?.resultList?.result).flatMap((r) => montar({ titulo: r.title, autores: lista(r.authorList?.author).map((a) => a?.fullName), ano: r.pubYear, revista: r.journalInfo?.journal?.title, doi: r.doi, resumo: r.abstractText, citacoes: r.citedByCount }));
export const lerDoaj = (j: any) => itens(j?.results).flatMap(({ bibjson: b }) => (b ? montar({ titulo: b.title, autores: lista(b.author).map((a) => a?.name), ano: b.year, revista: b.journal?.title, doi: lista(b.identifier).find((i) => i?.type === "doi")?.id, web: lista(b.link)[0]?.url, resumo: b.abstract }) : []));
export const lerCrossref = (j: any) => itens(j?.message?.items).flatMap((i) => montar({ titulo: lista(i.title)[0], autores: lista(i.author).map((a) => [a?.given, a?.family].filter(Boolean).join(" ")), ano: lista(lista(i.issued?.["date-parts"])[0])[0], revista: lista(i["container-title"])[0], doi: i.DOI, resumo: i.abstract, citacoes: i["is-referenced-by-count"] }));
/* eslint-enable @typescript-eslint/no-explicit-any */

const pedir = async (url: string, sinal: AbortSignal): Promise<unknown> => {
  const r = await fetch(url, { signal: sinal, headers: { accept: "application/json" }, cache: "no-store" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
};

/** Bases abertas de estudos. Nenhuma exige chave; a do OpenAlex é opcional e só aumenta a cota do dia. */
const BASES: Busca[] = [
  async (q, s) => lerOpenAlex(await pedir(`https://api.openalex.org/works?search=${encodeURIComponent(q)}&per-page=${POR_BASE}&select=doi,title,publication_year,authorships,primary_location,abstract_inverted_index,cited_by_count,is_retracted${process.env.OPENALEX_API_KEY ? `&api_key=${encodeURIComponent(process.env.OPENALEX_API_KEY)}` : ""}`, s)),
  async (q, s) => lerCrossref(await pedir(`https://api.crossref.org/works?query.bibliographic=${encodeURIComponent(q)}&rows=${POR_BASE}&filter=has-abstract:true&select=title,DOI,author,issued,container-title,abstract,is-referenced-by-count`, s)),
  async (q, s) => lerDoaj(await pedir(`https://doaj.org/api/search/articles/${encodeURIComponent(q)}?pageSize=${POR_BASE}`, s)),
  async (q, s) => lerEuropePmc(await pedir(`https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(q)}&format=json&resultType=core&pageSize=${POR_BASE}`, s)),
];

/**
 * Junta as bases em rodízio (o melhor de cada uma primeiro), sem repetir o mesmo estudo. Quem não tem resumo fica
 * por último: sem ele, Anúbis só pode dizer que o estudo existe.
 */
export function juntar(porBase: Estudo[][], limite: number): Estudo[] {
  const vistos = new Set<string>();
  const todos: Estudo[] = [];
  for (let i = 0; i < Math.max(0, ...porBase.map((b) => b.length)); i++) for (const base of porBase) {
    const e = base[i];
    if (!e) continue;
    const chaves = [e.url.toLowerCase(), e.titulo.normalize("NFD").replace(/[^\p{L}\p{N}]/gu, "").toLowerCase()];
    if (chaves.some((c) => vistos.has(c))) continue;
    chaves.forEach((c) => vistos.add(c));
    todos.push(e);
  }
  return [...todos.filter((e) => e.resumo), ...todos.filter((e) => !e.resumo)].slice(0, limite);
}

/**
 * Procura em todas as bases ao mesmo tempo. Depois de `paciencia`, fica com o que já chegou em vez de esperar a mais
 * lenta. Uma base fora do ar não derruba as outras; todas fora, lança erro.
 */
export async function buscarEstudos(consulta: string, limite = 6, bases: Busca[] = BASES, paciencia = PACIENCIA_MS): Promise<Estudo[]> {
  const porBase: Estudo[][] = bases.map(() => []);
  let responderam = 0;
  const sair = new AbortController();
  const sinal = AbortSignal.any([sair.signal, AbortSignal.timeout(ESPERA_MS)]);
  await new Promise<void>((pronto) => {
    let faltam = bases.length;
    let venceu = false;
    const basta = () => porBase.some((b) => b.length > 0);
    const relogio = setTimeout(() => { venceu = true; if (basta()) pronto(); }, paciencia);
    bases.forEach((b, i) => void b(consulta, sinal)
      .then((r) => { porBase[i] = r; responderam++; }, () => {})
      .then(() => { if (--faltam === 0 || (venceu && basta())) { clearTimeout(relogio); pronto(); } }));
  });
  const achados = juntar(porBase, limite);
  sair.abort();
  if (responderam === 0) throw new Error("As bases de estudos não responderam.");
  return achados;
}
