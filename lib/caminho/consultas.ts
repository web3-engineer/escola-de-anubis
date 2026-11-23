import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Travessia } from "./estado";

/** Ids das provas marcadas numa porta. */
export async function provasMarcadas(sb: SupabaseClient, userId: string, capitulo: number): Promise<string[]> {
  const { data } = await sb.from("caminho_provas").select("prova").eq("user_id", userId).eq("capitulo", capitulo);
  return (data ?? []).map((r: { prova: string }) => r.prova);
}

/** Todas as travessias do membro, da primeira porta à última. */
export async function travessias(sb: SupabaseClient, userId: string): Promise<Travessia[]> {
  const { data } = await sb.from("caminho_travessias").select("capitulo, respostas, atravessado_em").eq("user_id", userId).order("capitulo");
  return (data ?? []).map((r: { capitulo: number; respostas: unknown; atravessado_em: string }) => ({
    capitulo: r.capitulo,
    respostas: Array.isArray(r.respostas) ? r.respostas.map(String) : [],
    atravessado_em: r.atravessado_em,
  }));
}
