import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

export type Declaracao = { n: number; juiz: string; lugar: string; invocacao: string; original: string; texto: string };

export const ARQUIVO_DECLARACOES = path.join(process.cwd(), "content", "balanca", "declaracoes.md");

let cache: Declaracao[] | null = null;

/** As 42 declarações da fórmula 125 (Budge, 1895), em ordem de 1 a 42. Só para o servidor. */
export function listarDeclaracoes(): Declaracao[] {
  if (process.env.NODE_ENV !== "development" && cache) return cache;
  const { data } = matter(fs.readFileSync(ARQUIVO_DECLARACOES, "utf8"));
  const lista = ((data.declaracoes ?? []) as Record<string, unknown>[])
    .map((d) => ({
      n: Number(d.n),
      juiz: String(d.juiz ?? ""),
      lugar: String(d.lugar ?? ""),
      invocacao: String(d.invocacao ?? ""),
      original: String(d.original ?? ""),
      texto: String(d.texto ?? ""),
    }))
    .sort((a, b) => a.n - b.n);
  cache = lista;
  return lista;
}
