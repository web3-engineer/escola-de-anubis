import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { dataEmSaoPaulo } from "@/lib/templo/dia";

export type Leitura = { ref: string; assunto: string };
/** O que um texto antigo ensina, dito com as nossas palavras, com a obra e o lugar para quem quiser conferir. */
export type Antigo = { ref: string; ensino: string };
export type Dogma = { n: number; slug: string; titulo: string; formula: string; corpo: string; oracao: string; viver: string[]; leituras: Leitura[]; antigos: Antigo[] };

const RAIZ = path.join(process.cwd(), "content", "igreja", "dogmas");

let cache: Dogma[] | null = null;

/** Os sete dogmas, na ordem. O arquivo `1-o-cristo-vivo.md` é o dogma 1, de slug `o-cristo-vivo`. */
export function listarDogmas(): Dogma[] {
  if (cache && process.env.NODE_ENV !== "development") return cache;
  cache = fs
    .readdirSync(RAIZ)
    .filter((f) => /^\d-[a-z-]+\.md$/.test(f))
    .map((f) => {
      const { data, content } = matter(fs.readFileSync(path.join(RAIZ, f), "utf8"));
      return {
        n: Number(f[0]),
        slug: f.slice(2, -3),
        titulo: String(data.titulo ?? ""),
        formula: String(data.formula ?? ""),
        corpo: content.trim(),
        oracao: String(data.oracao ?? ""),
        viver: (data.viver ?? []) as string[],
        leituras: (data.leituras ?? []) as Leitura[],
        antigos: (data.antigos ?? []) as Antigo[],
      };
    })
    .sort((a, b) => a.n - b.n);
  return cache;
}

export const lerDogma = (slug: string): Dogma | null => listarDogmas().find((d) => d.slug === slug) ?? null;

/** Um dogma por dia, na ordem, virando à meia-noite de São Paulo. */
export function dogmaDoDia(agora: Date): Dogma {
  const { ano, mes, dia } = dataEmSaoPaulo(agora);
  const todos = listarDogmas();
  return todos[Math.floor(Date.UTC(ano, mes - 1, dia) / 86_400_000) % todos.length]!;
}
