"use client";

import { arrumarLivro } from "@/lib/livros/arrumar";
import { lerArquivo } from "@/lib/livros/ler";
import { FalhaLivro } from "@/lib/livros/tipos";

type Arquivo = Parameters<typeof lerArquivo>[0];
type DoAcervo = { id: string; titulo: string; autor: string; idioma: string };
/** `estante`: a prateleira da Biblioteca, quando o admin põe o livro para todos. */
type Opcoes = { acervo?: DoAcervo; estante?: string };
const CAIU = "A conexão caiu no meio. Tente de novo.";
const erroDe = async (r: Response) => ((await r.json().catch(() => null)) as { erro?: string } | null)?.erro ?? "Não consegui guardar o livro agora. Tente de novo.";

/** Lê o livro neste aparelho e guarda só o texto, na estante da pessoa ou na Biblioteca de todos. Devolve o nome da obra para abrir. */
export async function guardarNaEstante(arquivo: Arquivo, aoAndar: (texto: string) => void, { acervo, estante }: Opcoes = {}): Promise<string> {
  aoAndar("Lendo o livro…");
  const lido = await lerArquivo(arquivo, (parte) => aoAndar(`Lendo o livro… ${Math.round(parte * 100)}%`));
  const livro = arrumarLivro(acervo ? { ...lido, titulo: acervo.titulo, autor: acervo.autor, idioma: acervo.idioma } : lido);
  aoAndar(estante ? "Pondo na Biblioteca…" : "Guardando na sua estante…");
  const r = await fetch("/api/livros", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...livro, acervo: acervo?.id ?? null, estante }) }).catch(() => null);
  if (!r) throw new FalhaLivro(CAIU);
  if (!r.ok) throw new FalhaLivro(await erroDe(r));
  return ((await r.json()) as { obra: string }).obra;
}

/** O livro chega aos poucos: mostra quanto já veio. */
async function baixar(r: Response, aoAndar: (texto: string) => void): Promise<ArrayBuffer> {
  const total = Number(r.headers.get("x-tamanho"));
  if (!r.body || !total) return r.arrayBuffer();
  const leitor = r.body.getReader();
  const tudo = new Uint8Array(total);
  for (let veio = 0; ; ) {
    const { done, value } = await leitor.read();
    if (done) {
      if (veio !== total) throw new FalhaLivro(CAIU);
      return tudo.buffer;
    }
    tudo.set(value, veio);
    veio += value.length;
    aoAndar(`Buscando o livro… ${Math.round((veio / total) * 100)}%`);
  }
}

/** Busca o livro no acervo livre, pelo nosso servidor, e o guarda como os outros. */
export async function guardarDoAcervo(l: DoAcervo, aoAndar: (texto: string) => void, estante?: string): Promise<string> {
  aoAndar("Buscando o livro…");
  const r = await fetch(`/api/acervo/${l.id}`).catch(() => null);
  if (!r) throw new FalhaLivro(CAIU);
  if (!r.ok) throw new FalhaLivro(await erroDe(r));
  const dados = await baixar(r, aoAndar).catch(() => null);
  if (!dados) throw new FalhaLivro(CAIU);
  return guardarNaEstante({ name: `${l.id}.epub`, size: dados.byteLength, arrayBuffer: async () => dados }, aoAndar, { acervo: l, estante });
}

export const mensagemDaFalha = (e: unknown) => (e instanceof FalhaLivro ? e.message : "Não consegui abrir este livro. Tente outro arquivo.");
