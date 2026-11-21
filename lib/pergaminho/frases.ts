import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { DateTime } from "luxon";

/** Uma frase do Pergaminho do dia: sempre com autor, obra e link para o trecho exato na Biblioteca. */
export type Frase = { texto: string; autor: string; obra: string; link: string };

const ARQ = path.join(process.cwd(), "content", "pergaminho", "frases.md");
let cache: Frase[] | null = null;

export function listarFrases(arq = ARQ): Frase[] {
  if (arq === ARQ && cache && process.env.NODE_ENV !== "development") return cache;
  const { data } = matter(fs.readFileSync(arq, "utf8"));
  const frases = ((data.frases ?? []) as Frase[]).map((f) => ({ texto: String(f.texto).trim(), autor: String(f.autor), obra: String(f.obra), link: String(f.link) }));
  if (arq === ARQ) cache = frases;
  return frases;
}

/** A frase do dia no fuso da Escola: todos veem a mesma do começo ao fim do dia em São Paulo. */
export function fraseDoDia(agora: Date, frases: Frase[]): Frase {
  const d = DateTime.fromJSDate(agora).setZone("America/Sao_Paulo");
  const dias = Math.floor(Date.UTC(d.year, d.month - 1, d.day) / 86_400_000);
  return frases[dias % frases.length]!;
}
