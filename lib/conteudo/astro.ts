import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import type { Signo } from "@/lib/astro/tipos";

const RAIZ = path.join(process.cwd(), "content", "astro");

type Doc = { dados: Record<string, unknown>; corpo: string };

function ler(pasta: string, nome: string | number): Doc | null {
  const arq = path.join(RAIZ, pasta, `${nome}.md`);
  if (!fs.existsSync(arq)) return null;
  const { data, content } = matter(fs.readFileSync(arq, "utf8"));
  return { dados: data, corpo: content.trim() };
}

const str = (x: unknown) => (x === undefined || x === null ? "" : String(x));

/** Separa um parágrafo que começa com "**Rótulo:**" do resto do corpo. */
function extrair(corpo: string, rotulo: string): [string, string] {
  const re = new RegExp(`^\\*\\*${rotulo}:?\\*\\*:?\\s*(.+)$`, "im");
  const m = corpo.match(re);
  if (!m) return [corpo, ""];
  const trecho = m[1]!.trim();
  return [corpo.replace(m[0], "").replace(/\n{3,}/g, "\n\n").trim(), trecho.charAt(0).toUpperCase() + trecho.slice(1)];
}

export type LeituraSigno = { titulo: string; resumo: string; elemento: string; modalidade: string; regente: string; corpo: string; comLua: string; ascendente: string };

export function lerSigno(s: Signo): LeituraSigno | null {
  const d = ler("signos", s);
  if (!d) return null;
  const [semLua, comLua] = extrair(d.corpo, "Com a Lua aqui");
  const [corpo, ascendente] = extrair(semLua, "Ascendente");
  return {
    titulo: str(d.dados.titulo),
    resumo: str(d.dados.resumo),
    elemento: str(d.dados.elemento),
    modalidade: str(d.dados.modalidade),
    regente: str(d.dados.regente),
    corpo,
    comLua,
    ascendente,
  };
}

export type Leitura = { titulo: string; resumo: string; corpo: string; extra: Record<string, string> };

function leitura(pasta: string, nome: string | number): Leitura | null {
  const d = ler(pasta, nome);
  if (!d) return null;
  const { titulo, resumo, ...resto } = d.dados;
  return { titulo: str(titulo), resumo: str(resumo), corpo: d.corpo, extra: Object.fromEntries(Object.entries(resto).map(([k, v]) => [k, str(v)])) };
}

export const lerCasa = (n: number) => leitura("casas", n);
export const lerNodo = (s: Signo) => leitura("nodo", s);
export const lerRaio = (n: number) => leitura("raios", n);
export const lerCapitulo = (n: number) => leitura("capitulos", n);
