import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import type { AspectoNatal } from "@/lib/astro/aspectos";
import type { Corpo, Signo } from "@/lib/astro/tipos";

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

/** O trecho de um documento que fica sob "## chave". */
function secao(corpo: string, chave: string): string | null {
  const partes = corpo.split(/^## /m);
  const achada = partes.find((p) => p.startsWith(`${chave}\n`));
  return achada ? achada.slice(chave.length).trim() : null;
}

export type PlanetaPessoal = "mercurio" | "venus" | "marte";
export type LeituraPlaneta = { tema: string; retrogrado: string; texto: string };

/** O que um planeta pessoal diz num signo. */
export function lerPlaneta(c: PlanetaPessoal, s: Signo): LeituraPlaneta | null {
  const d = ler("planetas", c);
  const texto = d && secao(d.corpo, s);
  return texto ? { tema: str(d.dados.tema), retrogrado: str(d.dados.retrogrado), texto } : null;
}

const FLUIDOS: AspectoNatal["aspecto"][] = ["sextil", "trígono"];

/** A conversa entre dois planetas: o assunto deles e o que o ângulo faz com ela. */
export function lerAspecto(a: { corpoA: Corpo; corpoB: Corpo; aspecto: AspectoNatal["aspecto"] }): string | null {
  const d = ler("aspectos", "pares");
  const par = d && secao(d.corpo, `${a.corpoA}-${a.corpoB}`);
  if (!par) return null;
  const [semTensao, tensao] = extrair(par, "Tensiona");
  const [tema, flui] = extrair(semTensao, "Flui");
  // Sem "Flui", o par só existe em conjunção (Sol com Mercúrio ou Vênus) e o próprio tema já diz tudo.
  const efeito = a.aspecto === "conjunção" ? flui && str(d.dados["conjunção"]) : FLUIDOS.includes(a.aspecto) ? flui : tensao;
  return [tema, efeito].filter(Boolean).join(" ");
}
