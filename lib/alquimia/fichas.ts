import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import type { Fonte } from "@/lib/biblioteca/carregar";

export type Sala = "a" | "b";
export type Ficha = {
  slug: string;
  sala: Sala;
  titulo: string;
  resumo: string;
  corpo: string;
  fontes: Fonte[];
  revisado: boolean;
  cientifico?: string;
  familia?: string;
  tradicao?: string;
  intencao?: string;
  diluicao?: string;
  contraindicacoes?: string[];
  nomes?: string[];
  aviso_brasil?: string;
  aviso_outros?: string;
};

export const RAIZ_ALQUIMIA = path.join(process.cwd(), "content", "alquimia");
const SLUG = /^[a-z0-9-]+$/;

function ler(raiz: string, sala: Sala, slug: string): Ficha | null {
  const arq = path.join(raiz, sala, `${slug}.md`);
  if (!SLUG.test(slug) || !fs.existsSync(arq)) return null;
  const { data, content } = matter(fs.readFileSync(arq, "utf8"));
  return { ...(data as Partial<Ficha>), slug, sala, titulo: String(data.titulo), resumo: String(data.resumo ?? ""), corpo: content.trim(), fontes: (data.fontes ?? []) as Fonte[], revisado: data.revisado === true } as Ficha;
}

/** Sala B só lista fichas que o dono marcou `revisado: true`. */
export function listarFichas(sala: Sala, raiz = RAIZ_ALQUIMIA): Ficha[] {
  const dir = path.join(raiz, sala);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .map((f) => ler(raiz, sala, f.replace(/\.md$/, "")))
    .filter((f): f is Ficha => f !== null && (sala === "a" || f.revisado))
    .sort((x, y) => x.titulo.localeCompare(y.titulo, "pt"));
}

export function lerFicha(slug: string, raiz = RAIZ_ALQUIMIA): Ficha | null {
  const a = ler(raiz, "a", slug);
  if (a) return a;
  const b = ler(raiz, "b", slug);
  return b?.revisado ? b : null;
}

/** Quantas fichas da Sala B esperam revisão do dono (para o aviso "em preparação" e o admin). */
export function pendentesRevisao(raiz = RAIZ_ALQUIMIA): number {
  const dir = path.join(raiz, "b");
  if (!fs.existsSync(dir)) return 0;
  return fs.readdirSync(dir).filter((f) => f.endsWith(".md") && !ler(raiz, "b", f.replace(/\.md$/, ""))?.revisado).length;
}

export function lerTermo(raiz = RAIZ_ALQUIMIA): string {
  const arq = path.join(raiz, "termo.md");
  return fs.existsSync(arq) ? matter(fs.readFileSync(arq, "utf8")).content.trim() : "";
}
