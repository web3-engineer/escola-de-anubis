"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { exigirAdmin, exigirMembro } from "@/lib/sessao";
import { enviarAvisosPendentes } from "@/lib/avisos/pendentes";
import { fotosRemovidas, prefixoFotosLoja } from "./fotos";
import { ehTipoPixEscola, normalizarPixEscola, type TipoPixEscola } from "./pix";
import { validarMeuProduto, validarProduto, type EntradaMeuProduto, type EntradaProduto } from "./produto";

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
  revalidatePath("/recomendacoes");
  revalidatePath("/admin/recomendacoes");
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

  const { data: antes } = await tabela().select("imagens").eq("id", id).is("vendedor", null).maybeSingle<{ imagens: string[] }>();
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

/** Cria ou muda um produto de quem passou pela curadoria. As regras (quem pode, quantos, de onde vêm as fotos) moram no banco. */
export async function salvarMeuProduto(id: string | null, entrada: EntradaMeuProduto): Promise<Resultado> {
  const s = await exigirMembro();
  if (id !== null && !z.uuid().safeParse(id).success) return { ok: false, erro: "Produto inválido." };
  const v = validarMeuProduto(entrada, `${prefixoFotosLoja(base())}vendedores/${s.user.id}/`);
  if (!v.ok) return v;
  const tabela = () => s.supabase.from("loja_produtos");
  if (id === null) {
    const { data, error } = await tabela().insert({ ...v.dados, vendedor: s.user.id }).select("id").single<{ id: string }>();
    if (error || !data) return { ok: false, erro: error?.message === "muitos_produtos" ? "Cabem até 30 produtos. Apague um para pôr outro." : "Não consegui criar o produto. Tente de novo." };
    atualizarPaginas();
    return { ok: true, id: data.id };
  }
  const { data: antes } = await tabela().select("imagens").eq("id", id).eq("vendedor", s.user.id).maybeSingle<{ imagens: string[] }>();
  if (!antes) return { ok: false, erro: "Produto não encontrado." };
  const { data, error } = await tabela().update({ ...v.dados, atualizado_em: new Date().toISOString() }).eq("id", id).eq("vendedor", s.user.id).select("id");
  if (error || !data?.length) return { ok: false, erro: "Não consegui salvar o produto. Tente de novo." };
  await apagarFotosOrfas(s.supabase, antes.imagens.filter((u) => !v.dados.imagens.includes(u)), id);
  atualizarPaginas();
  return { ok: true, id };
}

export async function apagarMeuProduto(id: string): Promise<{ ok: boolean; erro?: string }> {
  const s = await exigirMembro();
  if (!z.uuid().safeParse(id).success) return { ok: false, erro: "Produto inválido." };
  const { data, error } = await s.supabase.from("loja_produtos").delete().eq("id", id).eq("vendedor", s.user.id).select("imagens");
  if (error || !data?.length) return { ok: false, erro: "Não consegui apagar o produto. Tente de novo." };
  await apagarFotosOrfas(s.supabase, (data[0] as { imagens: string[] }).imagens, id);
  atualizarPaginas();
  return { ok: true };
}

/** Um ADM tira do ar o produto de um membro (ou o devolve). Quem vende não consegue desfazer. */
export async function barrarProduto(id: string, barrar: boolean): Promise<{ erro?: string }> {
  const s = await exigirAdmin();
  if (!z.uuid().safeParse(id).success) return { erro: "Produto inválido." };
  const { data, error } = await s.supabase.from("loja_produtos").update({ barrado: barrar === true }).eq("id", id).not("vendedor", "is", null).select("id");
  if (error || !data?.length) return { erro: "Não consegui agora. Tente de novo." };
  atualizarPaginas();
  return {};
}

/** A chave que recebe as doações. Os outros ADMs são avisados pelo banco. `chave` vazia tira o cartão do ar. */
export async function salvarPix(entrada: { tipo: string; chave: string; nome: string }): Promise<{ erro?: string }> {
  const s = await exigirAdmin();
  const tirar = !String(entrada.chave ?? "").trim();
  if (!tirar && !ehTipoPixEscola(entrada.tipo)) return { erro: "Escolha o tipo da chave." };
  const chave = tirar ? null : normalizarPixEscola(entrada.tipo as TipoPixEscola, entrada.chave);
  if (!tirar && !chave) return { erro: "A chave não confere com o tipo escolhido." };
  const nome = String(entrada.nome ?? "").trim().replace(/\s+/g, " ");
  if (!tirar && (nome.length < 2 || nome.length > 80)) return { erro: "Escreva o nome de quem recebe, como aparece no banco." };
  const { error } = await s.supabase.rpc("definir_pix", { p_tipo: tirar ? null : entrada.tipo, p_chave: chave, p_nome: tirar ? null : nome });
  if (error) return { erro: "Não consegui salvar a chave. Tente de novo." };
  after(() => enviarAvisosPendentes(new Date()).catch((e) => console.error("Aviso do Pix:", e instanceof Error ? e.message : "falha no envio")));
  atualizarPaginas();
  return {};
}
