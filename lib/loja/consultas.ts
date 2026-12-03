import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { COLUNAS_PRODUTO, deLinha, type LinhaProduto, type Produto } from "./produto";

/** Produtos que a vitrine mostra: publicados e com foto, na ordem escolhida no painel. */
export async function produtosPublicados(sb: SupabaseClient): Promise<Produto[]> {
  const { data, error } = await sb.from("loja_produtos").select(COLUNAS_PRODUTO).eq("publicado", true).order("ordem").order("criado_em");
  if (error) throw new Error("Não foi possível carregar a loja.");
  return ((data ?? []) as LinhaProduto[]).filter((l) => l.imagens.length > 0).map(deLinha);
}

/** Todos os produtos, rascunhos incluídos (o RLS só entrega os rascunhos a administradores). */
export async function todosOsProdutos(sb: SupabaseClient): Promise<LinhaProduto[]> {
  const { data, error } = await sb.from("loja_produtos").select(COLUNAS_PRODUTO).order("ordem").order("criado_em");
  if (error) throw new Error("Não foi possível carregar os produtos.");
  return (data ?? []) as LinhaProduto[];
}
