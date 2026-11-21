import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { ehEstante, type EstanteSlug } from "./estantes";
import { ehNatureza, type Natureza } from "./natureza";

export type Fonte = { autor: string; obra: string; ano: number; pagina?: string; link?: string };
export type VerbeteResumo = { slug: string; titulo: string; tradicao: string; natureza: Natureza; resumo: string; tags: string[] };
export type Verbete = VerbeteResumo & { corpo: string; fontes: Fonte[]; relacionados: string[] };
export type Secao = { ancora: string; original: string; traducao: string };
export type Capitulo = { n: number; titulo: string; secoes: Secao[] };
export type Texto = {
  obra: string;
  titulo: string;
  autor: string;
  ano: number;
  tradutor?: string;
  fonte?: string;
  nota?: string;
  estante: EstanteSlug;
  natureza: Natureza;
  resumo: string;
  edicao?: string;
  avisoEditorial?: string;
  paginasAprox?: number;
  serie?: string;
  ordem?: number;
  /** Imagem da ficha (caminho em public/), ex.: a prancha da Tábua Isíaca. */
  imagem?: string;
  /** Capa real (caminho em public/capas/), link do item de origem e cor da lombada. */
  capa?: string;
  capaFonte?: string;
  capaCor?: string;
  /** Capa de pano sem letras: o título entra por cima, em dourado. */
  capaTitulo?: boolean;
  capitulos: Capitulo[];
  secoes: Secao[];
};
export type ObraResumo = Pick<Texto, "obra" | "titulo" | "autor" | "ano" | "tradutor" | "estante" | "natureza" | "resumo" | "serie" | "ordem" | "capa" | "capaCor" | "capaTitulo" | "paginasAprox">;

export const RAIZ_BIBLIOTECA = path.join(process.cwd(), "content", "biblioteca");
const SLUG = /^[a-z0-9-]+$/;

const cache = new Map<string, unknown>();
function memo<T>(chave: string, f: () => T): T {
  if (process.env.NODE_ENV === "development") return f();
  if (!cache.has(chave)) cache.set(chave, f());
  return cache.get(chave) as T;
}

const arquivos = (dir: string, ext = ".md") =>
  fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(ext)).sort() : [];

function verbeteDe(raiz: string, slug: string): Verbete | null {
  const arq = path.join(raiz, "verbetes", `${slug}.md`);
  if (!SLUG.test(slug) || !fs.existsSync(arq)) return null;
  const { data, content } = matter(fs.readFileSync(arq, "utf8"));
  const natureza = String(data.natureza ?? "");
  if (!ehNatureza(natureza)) throw new Error(`Verbete ${slug}: natureza inválida (${natureza || "vazia"})`);
  return {
    slug,
    titulo: String(data.titulo),
    tradicao: String(data.tradicao),
    natureza,
    resumo: String(data.resumo ?? ""),
    tags: (data.tags ?? []).map(String),
    corpo: content.trim(),
    fontes: (data.fontes ?? []) as Fonte[],
    relacionados: (data.relacionados ?? []).map(String),
  };
}

/** Todos os verbetes completos (para busca), em ordem alfabética de título. */
export function todosVerbetes(raiz = RAIZ_BIBLIOTECA): Verbete[] {
  return memo(`v:${raiz}`, () =>
    arquivos(path.join(raiz, "verbetes"))
      .map((f) => verbeteDe(raiz, f.replace(/\.md$/, "")))
      .filter((v): v is Verbete => v !== null)
      .sort((a, b) => a.titulo.localeCompare(b.titulo, "pt")),
  );
}

export function listarVerbetes(raiz = RAIZ_BIBLIOTECA): VerbeteResumo[] {
  return todosVerbetes(raiz).map(({ slug, titulo, tradicao, natureza, resumo, tags }) => ({ slug, titulo, tradicao, natureza, resumo, tags }));
}

export function lerVerbete(slug: string, raiz = RAIZ_BIBLIOTECA): Verbete | null {
  return todosVerbetes(raiz).find((v) => v.slug === slug) ?? null;
}

export function lerTexto(obra: string, raiz = RAIZ_BIBLIOTECA): Texto | null {
  if (!SLUG.test(obra)) return null;
  return memo(`t:${raiz}:${obra}`, () => {
    const dir = path.join(raiz, "textos", obra);
    const meta = path.join(dir, "obra.md");
    if (!fs.existsSync(meta)) return null;
    const { data } = matter(fs.readFileSync(meta, "utf8"));
    const capitulos = arquivos(dir)
      .filter((f) => f !== "obra.md")
      .map((f, i) => {
        const { data: c } = matter(fs.readFileSync(path.join(dir, f), "utf8"));
        const secoes = ((c.secoes ?? []) as Secao[]).map((s) => ({
          ancora: String(s.ancora),
          original: String(s.original ?? "").trim(),
          traducao: String(s.traducao ?? "").trim(),
        }));
        return { n: i + 1, titulo: String(c.titulo ?? f), secoes };
      });
    const estante = String(data.estante ?? "");
    if (!ehEstante(estante)) throw new Error(`Obra ${obra}: estante inválida (${estante || "vazia"})`);
    const natureza = String(data.natureza ?? "");
    if (!ehNatureza(natureza)) throw new Error(`Obra ${obra}: natureza inválida (${natureza || "vazia"})`);
    return {
      obra,
      titulo: String(data.titulo),
      autor: String(data.autor),
      ano: Number(data.ano),
      ...(data.tradutor ? { tradutor: String(data.tradutor) } : {}),
      ...(data.fonte ? { fonte: String(data.fonte) } : {}),
      ...(data.nota ? { nota: String(data.nota) } : {}),
      estante,
      natureza,
      resumo: String(data.resumo ?? "").trim(),
      ...(data.edicao ? { edicao: String(data.edicao) } : {}),
      ...(data.aviso_editorial ? { avisoEditorial: String(data.aviso_editorial) } : {}),
      ...(data.paginas_aprox ? { paginasAprox: Number(data.paginas_aprox) } : {}),
      ...(data.serie ? { serie: String(data.serie) } : {}),
      ...(data.ordem !== undefined ? { ordem: Number(data.ordem) } : {}),
      ...(typeof data.imagem === "string" && data.imagem.startsWith("/") ? { imagem: data.imagem } : {}),
      ...(typeof data.capa === "string" && /^\/capas\/[a-z0-9-]+\.webp$/.test(data.capa) ? { capa: data.capa } : {}),
      ...(typeof data.capa_fonte === "string" && /^https:\/\//.test(data.capa_fonte) ? { capaFonte: data.capa_fonte } : {}),
      ...(typeof data.capa_cor === "string" && /^#[0-9a-fA-F]{6}$/.test(data.capa_cor) ? { capaCor: data.capa_cor } : {}),
      ...(data.capa_titulo === true ? { capaTitulo: true } : {}),
      capitulos,
      secoes: capitulos.flatMap((c) => c.secoes),
    };
  });
}

/** Número do capítulo (1…) que contém a âncora, ou null. */
export function capituloDaAncora(t: Texto, ancora: string): number | null {
  return t.capitulos.find((c) => c.secoes.some((s) => s.ancora === ancora))?.n ?? null;
}

export function listarObras(raiz = RAIZ_BIBLIOTECA): ObraResumo[] {
  const dir = path.join(raiz, "textos");
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .sort()
    .map((obra) => lerTexto(obra, raiz))
    .filter((t): t is Texto => t !== null)
    .map(({ obra, titulo, autor, ano, tradutor, estante, natureza, resumo, serie, ordem, capa, capaCor, capaTitulo, paginasAprox }) => ({ obra, titulo, autor, ano, tradutor, estante, natureza, resumo, serie, ordem, capa, capaCor, capaTitulo, paginasAprox }));
}
