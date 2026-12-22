import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import type { Signo } from "@/lib/astro/tipos";

const RAIZ = path.join(process.cwd(), "content", "arvore");

/** O texto de uma esfera e a sua prática. */
export function lerSefira(slug: string): { texto: string; pratica: string } | null {
  const arq = path.join(RAIZ, "sefirot", `${slug}.md`);
  if (!fs.existsSync(arq)) return null;
  const { data, content } = matter(fs.readFileSync(arq, "utf8"));
  return { texto: content.trim(), pratica: String(data.pratica ?? "") };
}

/** A leitura do mês hebraico, pelo signo que o Sefer Yetzirah lhe dá. */
export function lerMes(signo: Signo): string | null {
  const { content } = matter(fs.readFileSync(path.join(RAIZ, "meses.md"), "utf8"));
  const parte = content.split(/^## /m).find((p) => p.startsWith(`${signo}\n`));
  return parte ? parte.slice(signo.length).trim() : null;
}
