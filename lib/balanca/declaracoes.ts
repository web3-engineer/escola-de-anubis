import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

export type Declaracao = { n: number; juiz: string; lugar: string; invocacao: string; original: string; texto: string };

export const ARQUIVO_DECLARACOES = path.join(process.cwd(), "content", "balanca", "declaracoes.md");
const TOTAL = 42;

/** Lê e valida o conteúdo do arquivo; lança Error nomeando o item com problema. */
export function lerDeclaracoes(conteudo: string): Declaracao[] {
  const { data } = matter(conteudo);
  const bruto = data.declaracoes;
  if (!Array.isArray(bruto)) throw new Error("declaracoes.md: faltou a chave `declaracoes`");
  if (bruto.length !== TOTAL) throw new Error(`declaracoes.md: esperava ${TOTAL} declarações, achei ${bruto.length}`);
  const lista = (bruto as Record<string, unknown>[])
    .map((d) => ({
      n: Number(d?.n),
      juiz: typeof d?.juiz === "string" ? d.juiz : "",
      lugar: typeof d?.lugar === "string" ? d.lugar : "",
      invocacao: typeof d?.invocacao === "string" ? d.invocacao : "",
      original: typeof d?.original === "string" ? d.original : "",
      texto: typeof d?.texto === "string" ? d.texto : "",
    }))
    .sort((a, b) => a.n - b.n);
  lista.forEach((d, i) => {
    const onde = `declaração ${Number.isNaN(d.n) ? `#${i + 1} (n inválido)` : d.n}`;
    if (d.n !== i + 1) throw new Error(`declaracoes.md: ${onde}: n deveria ser ${i + 1} (duplicado, faltando ou inválido)`);
    for (const k of ["juiz", "invocacao", "original", "texto"] as const) {
      if (d[k].trim() === "") throw new Error(`declaracoes.md: declaração ${d.n}: campo \`${k}\` vazio ou ausente`);
    }
    if (!d.invocacao.startsWith("Ó ") || !d.invocacao.endsWith(",")) {
      throw new Error(`declaracoes.md: declaração ${d.n}: invocacao deve começar com "Ó " e terminar com ","`);
    }
  });
  return Object.freeze(lista.map((d) => Object.freeze(d))) as Declaracao[];
}

let cache: Declaracao[] | null = null;

/** As 42 declarações da fórmula 125 (Budge, 1895), em ordem de 1 a 42. Só para o servidor. */
export function listarDeclaracoes(): Declaracao[] {
  if (process.env.NODE_ENV !== "development" && cache) return cache;
  const lista = lerDeclaracoes(fs.readFileSync(ARQUIVO_DECLARACOES, "utf8"));
  cache = lista;
  return lista;
}
