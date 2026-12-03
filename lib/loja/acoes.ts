"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigirAdmin } from "@/lib/sessao";
import { fotosRemovidas, prefixoFotosLoja } from "./fotos";
import { validarProduto, type EntradaProduto } from "./produto";

type Resultado = { ok: true; id: string } | { ok: false; erro: string };
const base = () => process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";

type Sb = Awaited<ReturnType<typeof exigirAdmin>>["supabase"];

/** Apaga do armazenamento as fotos do painel que nenhum outro produto usa. Falha aqui não desfaz o que já foi salvo. */
async function apagarFotosOrfas(sb: Sb, urls: string[], idAtual: string) {
  const remover = fotosRemovidas(urls, [], base());
  if (!remover.length) return;
  const { data: outros } = await sb.from("loja_produtos").select("imagens").neq("id", idAtual).overlaps("imagens", urls);
  const emUso = new Set(((outros ?? []) as { imagens: string[] }[]).flatMap((o) => fotosRemovidas(o.imagens, [], base())));
  const livres = remover.filter((c) => !emUso.has(c));
  if (!livres.length) return;
  const { error } = await sb.storage.from("loja").remove(livres);
  if (error) console.error("loja: não consegui apagar fotos do armazenamento", error.message);
}

function atualizarPaginas() {
  revalidatePath("/loja");
  revalidatePath("/admin/loja");
}

/** Cria (id null) ou atualiza um produto. Fotos enviadas pelo painel que saíram do produto são apagadas do armazenamento. */
export async function salvarProduto(id: string | null, entrada: EntradaProduto): Promise<Resultado> {
  const s = await exigirAdmin();
  if (id !== null && !z.string().uuid().safeParse(id).success) return { ok: false, erro: "Produto inválido." };
  const v = validarProduto(entrada, base() ? prefixoFotosLoja(base()) : undefined);
  if (!v.ok) return v;
  const tabela = () => s.supabase.from("loja_produtos");

  if (id === null) {
    const { data, error } = await tabela().insert(v.dados).select("id").single<{ id: string }>();
    if (error || !data) return { ok: false, erro: "Não foi possível criar o produto." };
    atualizarPaginas();
    return { ok: true, id: data.id };
  }

  const { data: antes } = await tabela().select("imagens").eq("id", id).maybeSingle<{ imagens: string[] }>();
  if (!antes) return { ok: false, erro: "Produto não encontrado." };
  const { error } = await tabela().update({ ...v.dados, atualizado_em: new Date().toISOString() }).eq("id", id);
  if (error) return { ok: false, erro: "Não foi possível salvar o produto." };
  await apagarFotosOrfas(s.supabase, antes.imagens.filter((u) => !v.dados.imagens.includes(u)), id);
  atualizarPaginas();
  return { ok: true, id };
}

/** Apaga o produto e as fotos dele que foram enviadas pelo painel. A confirmação é feita na tela antes. */
export async function apagarProduto(id: string): Promise<{ ok: boolean; erro?: string }> {
  const s = await exigirAdmin();
  if (!z.string().uuid().safeParse(id).success) return { ok: false, erro: "Produto inválido." };
  const { data, error } = await s.supabase.from("loja_produtos").delete().eq("id", id).select("imagens");
  if (error || !data?.length) return { ok: false, erro: "Não foi possível apagar o produto." };
  await apagarFotosOrfas(s.supabase, (data[0] as { imagens: string[] }).imagens, id);
  atualizarPaginas();
  return { ok: true };
}
