import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { gunzip } from "node:zlib";
import { normalizar as semAcento } from "@/lib/biblioteca/buscar";

/** O acervo livre: livros em domínio público do Projeto Gutenberg. O índice vem de scripts/atualizar-acervo.mjs. */
export type LivroAcervo = { id: string; idioma: string; titulo: string; autor: string; temas: string };
type Linha = LivroAcervo & { t: string; a: string; m: string };

let indice: Promise<Linha[]> | null = null;
const carregar = () =>
  (indice ??= readFile(path.join(process.cwd(), "content", "acervo", "gutenberg.tsv.gz"))
    .then((b) => promisify(gunzip)(b))
    .then((b) => b.toString("utf8").trimEnd().split("\n").map((l) => {
      const [id = "", idioma = "", titulo = "", autor = "", temas = ""] = l.split("\t");
      return { id, idioma, titulo, autor, temas, t: semAcento(titulo), a: semAcento(autor), m: semAcento(temas) };
    }))
    .catch((e) => { indice = null; throw e; }));

export async function livroDoAcervo(id: string): Promise<LivroAcervo | null> {
  return (await carregar()).find((l) => l.id === id) ?? null;
}

/** Todas as palavras no título ou no autor; título que começa pelo termo vem antes, e o português antes das outras línguas. */
export async function buscarNoAcervo(p: { q: string; tema?: string; idioma?: string; limite?: number }): Promise<{ total: number; livros: LivroAcervo[] }> {
  const termo = semAcento(p.q).trim();
  const palavras = termo.split(/\s+/).filter(Boolean).slice(0, 8);
  const tema = p.tema ? new RegExp(p.tema) : null;
  if (!palavras.length && !tema) return { total: 0, livros: [] };
  const achados: { l: Linha; nota: number }[] = [];
  for (const l of await carregar()) {
    if (p.idioma && l.idioma !== p.idioma) continue;
    if (tema && !tema.test(l.m)) continue;
    if (!palavras.every((w) => l.t.includes(w) || l.a.includes(w))) continue;
    achados.push({ l, nota: (termo && l.t === termo ? 8 : 0) + (termo && l.t.startsWith(termo) ? 4 : 0) + (termo && l.t.includes(termo) ? 2 : 0) + (l.idioma === "pt" ? 1 : 0) });
  }
  achados.sort((x, y) => y.nota - x.nota || x.l.titulo.localeCompare(y.l.titulo, "pt"));
  return { total: achados.length, livros: achados.slice(0, p.limite ?? 40).map(({ l: { id, idioma, titulo, autor, temas } }) => ({ id, idioma, titulo, autor, temas })) };
}
