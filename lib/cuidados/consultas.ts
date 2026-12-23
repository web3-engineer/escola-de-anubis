import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export type CuidadoFeito = { dia: string; cuidado: string };

/** Os cuidados marcados por volta de hoje; quem sabe qual é o "hoje" é o aparelho. */
export async function cuidadosRecentes(sb: SupabaseClient, agora: Date): Promise<CuidadoFeito[]> {
  const desde = new Date(agora.getTime() - 86_400_000).toISOString().slice(0, 10);
  const { data } = await sb.from("cuidados_feitos").select("dia, cuidado").gte("dia", desde);
  return (data ?? []) as CuidadoFeito[];
}
