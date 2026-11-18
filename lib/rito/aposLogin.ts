import "server-only";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { destinoPorEtapa, type EtapaRito } from "@/lib/rito/destino";

/** Depois de abrir a sessão: diz para onde ir, conforme a etapa do rito em que a pessoa parou. */
export async function aposLogin(supabase: SupabaseClient, user: User): Promise<string> {
  const { data: perfil } = await supabase.from("profiles").select("rito_etapa").eq("id", user.id).single<{ rito_etapa: EtapaRito }>();
  return destinoPorEtapa(perfil?.rito_etapa);
}
