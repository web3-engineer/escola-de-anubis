import { RAIZ_BIBLIOTECA, listarObras, lerTexto, todosVerbetes, type ObraResumo, type VerbeteResumo } from "./carregar";
import type { FiltrosBusca } from "./filtros";
import type { Natureza } from "./natureza";

export type ResultadoBusca = {
  tipo: "verbete" | "texto" | "livro";
  slug: string;
  ancora?: string;
  titulo: string;
  trecho: string;
  href: string;
  /** Os livros que o admin pôs não têm. */
  natureza?: Natureza;
};

export const normalizar = (s: string) =>
  s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

const termosDe = (q: string) =>
  normalizar(q)
    .split(/[^\p{L}\p{N}]+/u)
    .filter((t) => t.length >= 2);

/** Conta quantos termos aparecem e com que peso. Todos os termos precisam aparecer em algum campo. */
function pontuar(termos: string[], campos: [string, number][]): number {
  let total = 0;
  for (const t of termos) {
    let melhor = 0;
    for (const [texto, peso] of campos) if (texto.includes(t)) melhor = Math.max(melhor, peso);
    if (melhor === 0) return 0;
    total += melhor;
  }
  return total;
}

function recorte(texto: string, termo: string, raio = 90): string {
  const limpo = texto.replace(/\s+/g, " ").trim();
  const i = normalizar(limpo).indexOf(termo);
  if (i < 0) return limpo.slice(0, raio * 2) + (limpo.length > raio * 2 ? "…" : "");
  const ini = Math.max(0, i - raio);
  const fim = Math.min(limpo.length, i + termo.length + raio);
  return `${ini > 0 ? "…" : ""}${limpo.slice(ini, fim)}${fim < limpo.length ? "…" : ""}`;
}

/** Verbetes não têm estante (têm tradição): com filtro de estante ativo, saem. */
const verbeteBate = (v: VerbeteResumo, f: FiltrosBusca) =>
  (!f.tipo || f.tipo === "verbete") && (!f.natureza || v.natureza === f.natureza) && (!f.tradicao || v.tradicao === f.tradicao) && !f.estante;
/** Livros não têm tradição (têm estante): com filtro de tradição ativo, saem. Trechos herdam a natureza e a estante do livro. */
const obraBate = (o: ObraResumo, f: FiltrosBusca, tipo: "livro" | "texto") =>
  (!f.tipo || f.tipo === tipo) && (!f.natureza || o.natureza === f.natureza) && !f.tradicao && (!f.estante || o.estante === f.estante);

const resultadoDeVerbete = (v: VerbeteResumo, trecho: string): ResultadoBusca => ({ tipo: "verbete", slug: v.slug, titulo: v.titulo, trecho, href: `/biblioteca/v/${v.slug}`, natureza: v.natureza });
const resultadoDeLivro = (o: ObraResumo): ResultadoBusca => ({ tipo: "livro", slug: o.obra, titulo: o.titulo, trecho: recorte(o.resumo, ""), href: `/biblioteca/textos/${o.obra}`, natureza: o.natureza });

type LivroPosto = { obra: string; titulo: string; autor: string; estante: string };
/** Os livros que o admin pôs, pelo título e autor. Eles não têm natureza nem tradição: com um desses filtros, saem. */
export function acharLivrosPostos(q: string, livros: LivroPosto[], f: FiltrosBusca = {}): ResultadoBusca[] {
  if ((f.tipo && f.tipo !== "livro") || f.natureza || f.tradicao) return [];
  const termos = termosDe(q);
  if (q.trim() && termos.length === 0) return [];
  return livros
    .filter((l) => (!f.estante || l.estante === f.estante) && (termos.length === 0 || pontuar(termos, [[normalizar(`${l.titulo} ${l.autor}`), 1]]) > 0))
    .map((l) => ({ tipo: "livro", slug: l.obra, titulo: l.titulo, trecho: l.autor, href: `/biblioteca/textos/${l.obra}` }));
}

/** Sem termo de busca: verbetes e livros que batem com os filtros, em ordem alfabética. Trechos exigem termo. */
export function listarPorFiltros(filtros: FiltrosBusca, raiz = RAIZ_BIBLIOTECA): ResultadoBusca[] {
  if (filtros.tipo === "texto") return [];
  return [
    ...todosVerbetes(raiz).filter((v) => verbeteBate(v, filtros)).map((v) => resultadoDeVerbete(v, v.resumo)),
    ...listarObras(raiz).filter((o) => obraBate(o, filtros, "livro")).map(resultadoDeLivro),
  ].sort((a, b) => a.titulo.localeCompare(b.titulo, "pt"));
}

/** Busca por termos, sem acento, em verbetes (título, resumo, tags, corpo), nos livros (título, autor, resumo) e nos parágrafos dos livros. */
export function buscarBiblioteca(q: string, limite = 5, raiz = RAIZ_BIBLIOTECA, filtros: FiltrosBusca = {}): ResultadoBusca[] {
  const termos = termosDe(q);
  if (termos.length === 0) return [];
  const achados: (ResultadoBusca & { pontos: number })[] = [];

  for (const v of todosVerbetes(raiz)) {
    if (!verbeteBate(v, filtros)) continue;
    const pontos = pontuar(termos, [
      [normalizar(v.titulo), 10],
      [normalizar(v.resumo), 4],
      [normalizar(v.tags.join(" ")), 3],
      [normalizar(v.corpo), 1],
    ]);
    if (pontos > 0) {
      const trechoFonte = normalizar(v.resumo).includes(termos[0]!) ? v.resumo : v.corpo;
      achados.push({ ...resultadoDeVerbete(v, recorte(trechoFonte, termos[0]!)), pontos: pontos + 0.5 });
    }
  }

  for (const o of listarObras(raiz)) {
    if (!obraBate(o, filtros, "livro")) continue;
    const pontos = pontuar(termos, [[normalizar(o.titulo), 10], [normalizar(`${o.autor} ${o.resumo}`), 3]]);
    if (pontos > 0) achados.push({ ...resultadoDeLivro(o), pontos: pontos + 1 });
  }

  for (const o of listarObras(raiz)) {
    if (!obraBate(o, filtros, "texto")) continue;
    const obra = o.obra;
    const t = lerTexto(obra, raiz);
    if (!t) continue;
    for (const c of t.capitulos) for (const s of c.secoes) {
      const orig = normalizar(s.original);
      const trad = normalizar(s.traducao);
      const pontos = pontuar(termos, [[orig, 2], [trad, 2]]);
      if (pontos === 0) continue;
      const frase = normalizar(q).trim();
      const bonus = orig.includes(frase) || trad.includes(frase) ? 5 : 0;
      // O trecho mostrado é sempre a tradução; centrado no termo quando ele aparece nela.
      const centro = trad.includes(termos[0]!) ? termos[0]! : "";
      achados.push({
        tipo: "texto",
        slug: obra,
        ancora: s.ancora,
        titulo: `${t.titulo} ${s.ancora.replace("-", ":")}`,
        trecho: recorte(s.traducao, centro),
        href: `/biblioteca/textos/${obra}/${c.n}#${s.ancora}`,
        natureza: o.natureza,
        pontos: pontos + bonus,
      });
    }
  }

  return achados
    .sort((a, b) => b.pontos - a.pontos || (a.tipo === "texto" && b.tipo === "texto" ? 0 : a.titulo.localeCompare(b.titulo, "pt")))
    .slice(0, limite)
    .map(({ pontos, ...r }) => (void pontos, r));
}
