import "server-only";
import { cache } from "react";
import { lerTexto, type Capitulo, type Secao, type Texto } from "@/lib/biblioteca/carregar";
import type { criarClienteServidor } from "@/lib/supabase/servidor";
import { lerLivro, type Dono } from "./guarda";
import { ancoraDoParagrafo, idDaObra, type LivroPessoal } from "./tipos";

type Sb = Awaited<ReturnType<typeof criarClienteServidor>>;
const COLUNAS = "id, user_id, estante, titulo, autor, idioma, origem, origem_id, sumario, palavras, criado_em";

/** Um livro pronto para o leitor. `daEscola`: tradução da Escola, que vem no próprio app. `meu`: colocado aqui, pela pessoa ou pelo admin. */
export type Obra = { obra: string; titulo: string; autor: string; idioma: string; capitulos: Capitulo[]; secoes: Secao[]; daEscola: Texto | null; meu: LivroPessoal | null };

/** Os últimos livros abertos ficam na memória: cada trecho narrado pede o livro de novo. */
const recentes = new Map<string, Capitulo[]>();
const CABEM = 6;

async function capitulosDe(dono: Dono, id: string): Promise<Capitulo[]> {
  const chave = `${dono ?? "escola"}/${id}`;
  const c = recentes.get(chave) ?? (await lerLivro(dono, id)).map((x, i) => ({ n: i + 1, titulo: x.titulo, secoes: x.paragrafos.map((p, j) => ({ ancora: ancoraDoParagrafo(i + 1, j + 1), original: "", traducao: p })) }));
  recentes.delete(chave);
  recentes.set(chave, c);
  if (recentes.size > CABEM) recentes.delete(recentes.keys().next().value!);
  return c;
}

/** O livro, se existir e a pessoa puder ler: os livros próprios só abrem para quem os colocou; os da Escola, para todos. */
export async function lerObraDaPessoa(sb: Sb, uid: string, obra: string): Promise<Obra | null> {
  const id = idDaObra(obra);
  if (!id) {
    const t = lerTexto(obra);
    return t && { obra: t.obra, titulo: t.titulo, autor: t.autor, idioma: "pt", capitulos: t.capitulos, secoes: t.secoes, daEscola: t, meu: null };
  }
  const { data: meu } = await sb.from("livros_pessoais").select(COLUNAS).eq("id", id).maybeSingle<LivroPessoal>();
  if (!meu || (meu.user_id !== null && meu.user_id !== uid)) return null;
  const capitulos = await capitulosDe(meu.user_id, id).catch(() => null);
  return capitulos && { obra, titulo: meu.titulo, autor: meu.autor, idioma: meu.idioma, capitulos, secoes: capitulos.flatMap((c) => c.secoes), daEscola: null, meu };
}

export async function meusLivros(sb: Sb, uid: string): Promise<LivroPessoal[]> {
  const { data } = await sb.from("livros_pessoais").select(COLUNAS).eq("user_id", uid).order("criado_em", { ascending: false });
  return (data ?? []) as LivroPessoal[];
}

/** Os livros que o admin pôs para todos. Uma leitura por pedido. */
export const livrosDaEscola = cache(async (sb: Sb): Promise<LivroPessoal[]> => {
  const { data } = await sb.from("livros_pessoais").select(COLUNAS).is("user_id", null).order("titulo");
  return (data ?? []) as LivroPessoal[];
});
