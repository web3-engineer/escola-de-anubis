"use client";

import { arrumarLivro } from "@/lib/livros/arrumar";
import { lerArquivo } from "@/lib/livros/ler";
import { FalhaLivro } from "@/lib/livros/tipos";

type Arquivo = Parameters<typeof lerArquivo>[0];
const CAIU = "A conexão caiu no meio. Tente de novo.";
const erroDe = async (r: Response) => ((await r.json().catch(() => null)) as { erro?: string } | null)?.erro ?? "Não consegui guardar o livro agora. Tente de novo.";

/** Lê o livro neste aparelho e guarda só o texto na estante da pessoa. Devolve o nome da obra para abrir. */
export async function guardarNaEstante(arquivo: Arquivo, aoAndar: (texto: string) => void, acervo?: { id: string; titulo: string; autor: string; idioma: string }): Promise<string> {
  aoAndar("Lendo o livro…");
  const lido = await lerArquivo(arquivo, (parte) => aoAndar(`Lendo o livro… ${Math.round(parte * 100)}%`));
  const livro = arrumarLivro(acervo ? { ...lido, titulo: acervo.titulo, autor: acervo.autor, idioma: acervo.idioma } : lido);
  aoAndar("Guardando na sua estante…");
  const r = await fetch("/api/livros", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...livro, acervo: acervo?.id ?? null }) }).catch(() => null);
  if (!r) throw new FalhaLivro(CAIU);
  if (!r.ok) throw new FalhaLivro(await erroDe(r));
  return ((await r.json()) as { obra: string }).obra;
}

/** Busca o livro no acervo livre, pelo nosso servidor, e o guarda como os outros. */
export async function guardarDoAcervo(l: { id: string; titulo: string; autor: string; idioma: string }, aoAndar: (texto: string) => void): Promise<string> {
  aoAndar("Buscando o livro…");
  const r = await fetch(`/api/acervo/${l.id}`).catch(() => null);
  if (!r) throw new FalhaLivro(CAIU);
  if (!r.ok) throw new FalhaLivro(await erroDe(r));
  const dados = await r.arrayBuffer().catch(() => null);
  if (!dados) throw new FalhaLivro(CAIU);
  return guardarNaEstante({ name: `${l.id}.epub`, size: dados.byteLength, arrayBuffer: async () => dados }, aoAndar, l);
}

export const mensagemDaFalha = (e: unknown) => (e instanceof FalhaLivro ? e.message : "Não consegui abrir este livro. Tente outro arquivo.");
