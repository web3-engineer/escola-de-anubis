import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { comAvatar } from "@/lib/forum/fotos";
import { COLUNAS_VENDEDOR, type Cadastro, type Candidato, type MensagemCuradoria } from "./tipos";

export async function meuCadastro(sb: SupabaseClient, eu: string): Promise<Cadastro | null> {
  const { data, error } = await sb.from("vendedores").select(COLUNAS_VENDEDOR).eq("user_id", eu).maybeSingle<Cadastro>();
  if (error) throw new Error("Não foi possível carregar o seu cadastro.");
  return data;
}

export async function mensagensDaCuradoria(sb: SupabaseClient, vendedor: string): Promise<MensagemCuradoria[]> {
  const { data, error } = await sb.rpc("curadoria_mensagens", { p_vendedor: vendedor });
  if (error) throw new Error("Não foi possível carregar a conversa.");
  return (data ?? []) as MensagemCuradoria[];
}

export async function candidatos(sb: SupabaseClient): Promise<Candidato[]> {
  const { data, error } = await sb.rpc("curadoria_lista");
  if (error) throw new Error("Não foi possível carregar a curadoria.");
  return comAvatar(sb, (data ?? []) as Candidato[]);
}
