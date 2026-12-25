import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { COLUNAS_PRODUTO, deLinha, type LinhaProduto, type Produto, type Vendedor } from "./produto";

/** O que a vitrine mostra: publicados e com foto. Os da Escola na ordem do painel; os da tribo, do mais novo ao mais antigo. */
export async function produtosPublicados(sb: SupabaseClient): Promise<{ escola: Produto[]; tribo: Produto[] }> {
  const [{ data, error }, vendem] = await Promise.all([sb.from("loja_produtos").select(COLUNAS_PRODUTO).eq("publicado", true).eq("barrado", false).order("ordem").order("criado_em"), sb.rpc("vendedores_publicos")]);
  if (error || vendem.error) throw new Error("Não foi possível carregar as recomendações.");
  const linhas = ((data ?? []) as LinhaProduto[]).filter((l) => l.imagens.length > 0);
  const quem = new Map(((vendem.data ?? []) as Vendedor[]).map((v) => [v.user_id, v]));
  return {
    escola: linhas.filter((l) => l.vendedor === null).map((l) => deLinha(l)),
    // Quem foi suspenso, saiu da curadoria ou está bloqueado não está em `quem`.
    tribo: linhas.flatMap((l) => { const v = quem.get(l.vendedor ?? ""); return v ? [deLinha(l, v)] : []; }).reverse(),
  };
}

/** Todos os produtos, rascunhos incluídos (o RLS só entrega os rascunhos a administradores). */
export async function todosOsProdutos(sb: SupabaseClient): Promise<LinhaProduto[]> {
  const { data, error } = await sb.from("loja_produtos").select(COLUNAS_PRODUTO).order("ordem").order("criado_em");
  if (error) throw new Error("Não foi possível carregar os produtos.");
  return (data ?? []) as LinhaProduto[];
}

export async function meusProdutos(sb: SupabaseClient, eu: string): Promise<LinhaProduto[]> {
  const { data, error } = await sb.from("loja_produtos").select(COLUNAS_PRODUTO).eq("vendedor", eu).order("criado_em", { ascending: false });
  if (error) throw new Error("Não foi possível carregar os seus produtos.");
  return (data ?? []) as LinhaProduto[];
}

export type PixEscola = { tipo: string; chave: string; nome: string };
export async function pixDaEscola(sb: SupabaseClient): Promise<PixEscola | null> {
  const { data } = await sb.rpc("pix_da_escola");
  return ((data ?? []) as PixEscola[])[0] ?? null;
}
