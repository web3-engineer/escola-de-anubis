import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import type { FaseLua } from "@/lib/astro/luaDoDia";
import { CORPOS, SIGNOS, type Corpo, type Signo } from "@/lib/astro/tipos";
import type { Aspecto } from "@/lib/ritual/ceu";

const RAIZ = path.join(process.cwd(), "content", "tarot");

/** O que rege cada carta, na correspondência da Golden Dawn: um planeta, um signo ou um elemento. */
export type Astro = Corpo | Signo | "ar" | "agua" | "fogo";
const ASTROS: readonly string[] = [...CORPOS, ...SIGNOS, "ar", "agua", "fogo"];

export type CartaTarot = {
  n: number;
  /** Nome do arquivo sem o número ("a-torre"); também é o nome da imagem em /arte/tarot/. */
  slug: string;
  titulo: string;
  /** Qual dos 7 capítulos do Despertar a carta ecoa (1–7). */
  capituloAfim: number;
  resumo: string;
  astro: Astro;
  /** A frase do astro que rege a carta. */
  regencia: string;
  luz: string;
  sombra: string;
  pratica: string;
  corpo: string;
  /** Há imagem final em /arte/tarot/{slug}.webp? Enquanto for false, a Mesa mostra o placeholder ornamental. */
  arte: boolean;
};

export type DicionarioCeu = {
  luas: Record<Signo, string>;
  fases: Record<FaseLua, string>;
  corpos: Record<"sol" | "lua" | "mercurio" | "venus" | "marte" | "saturno", string>;
  aspectos: Record<Aspecto, { verbo: string; tema: string }>;
  alvos: Record<"sol" | "lua" | "asc", string>;
};

const str = (x: unknown) => (x === undefined || x === null ? "" : String(x).trim());

function astroDe(x: unknown, arquivo: string): Astro {
  const a = str(x);
  if (!ASTROS.includes(a)) throw new Error(`Astro desconhecido em ${arquivo}: ${a}`);
  return a as Astro;
}

let cache: CartaTarot[] | null = null;

/** As 22 cartas, em ordem de número. */
export function listarCartas(): CartaTarot[] {
  if (cache) return cache;
  const pasta = path.join(RAIZ, "maiores");
  cache = fs
    .readdirSync(pasta)
    .filter((f) => f.endsWith(".md"))
    .map((arquivo) => {
      const { data, content } = matter(fs.readFileSync(path.join(pasta, arquivo), "utf8"));
      return {
        n: Number(data.n),
        slug: arquivo.replace(/\.md$/, "").replace(/^\d+-/, ""),
        titulo: str(data.titulo),
        capituloAfim: Number(data.capitulo_afim),
        resumo: str(data.resumo),
        astro: astroDe(data.astro, arquivo),
        regencia: str(data.regencia),
        luz: str(data.luz),
        sombra: str(data.sombra),
        pratica: str(data.pratica),
        corpo: content.trim(),
        arte: data.arte === true,
      };
    })
    .sort((a, b) => a.n - b.n);
  return cache;
}

export function lerCarta(n: number): CartaTarot | null {
  return listarCartas().find((c) => c.n === n) ?? null;
}

/** Dicionário em Markdown (só frontmatter) com as frases do céu: Lua, trânsitos, aspectos e alvos natais. */
export function lerDicionarioCeu(): DicionarioCeu {
  const { data } = matter(fs.readFileSync(path.join(RAIZ, "ceu.md"), "utf8"));
  return data as DicionarioCeu;
}
