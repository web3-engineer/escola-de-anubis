import "server-only";
import { cookies } from "next/headers";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { promoverSeDono } from "@/lib/admin/bootstrap";
import { destinoPorEtapa, type EtapaRito } from "@/lib/rito/destino";

/** Depois de abrir a sessão: promove o dono, consome o convite guardado (se houver) e diz para onde ir. */
export async function aposLogin(supabase: SupabaseClient, user: User): Promise<string> {
  await promoverSeDono(user.id, user.email);
  const loja = await cookies();
  const convite = loja.get("anubis_convite")?.value;
  if (convite) {
    await supabase.rpc("usar_convite", { codigo: convite });
    loja.delete("anubis_convite");
  }
  const { data: perfil } = await supabase.from("profiles").select("rito_etapa").eq("id", user.id).single<{ rito_etapa: EtapaRito }>();
  return destinoPorEtapa(perfil?.rito_etapa);
}
