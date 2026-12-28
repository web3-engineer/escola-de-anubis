import "server-only";
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { RAIZ_BIBLIOTECA } from "@/lib/biblioteca/carregar";
import { ehEstante } from "@/lib/biblioteca/estantes";
import { ehNatureza } from "@/lib/biblioteca/natureza";

type ObraDaEntrada = { obra: string; capa?: string };
const cache = new Map<string, ObraDaEntrada[]>();

/** A entrada precisa apenas do número de obras e das capas, não dos capítulos inteiros. */
export function obrasDaEntrada(raiz = RAIZ_BIBLIOTECA): ObraDaEntrada[] {
  if (process.env.NODE_ENV === "production" && cache.has(raiz)) return cache.get(raiz)!;
  const dir = path.join(raiz, "textos");
  const obras = !fs.existsSync(dir) ? [] : fs.readdirSync(dir).sort().flatMap((obra): ObraDaEntrada[] => {
    if (!/^[a-z0-9-]+$/.test(obra)) return [];
    const meta = path.join(dir, obra, "obra.md");
    if (!fs.existsSync(meta)) return [];
    const { data } = matter(fs.readFileSync(meta, "utf8"));
    if (!ehEstante(String(data.estante ?? "")) || !ehNatureza(String(data.natureza ?? ""))) throw new Error(`Obra ${obra}: metadados inválidos`);
    const capa = typeof data.capa === "string" && /^\/capas\/[a-z0-9-]+\.webp$/.test(data.capa) ? data.capa : undefined;
    return [{ obra, ...(capa ? { capa } : {}) }];
  });
  if (process.env.NODE_ENV === "production") cache.set(raiz, obras);
  return obras;
}
