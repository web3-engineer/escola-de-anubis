"use server";

import type { Mapa } from "@/lib/astro/tipos";
import { obterSessao } from "@/lib/sessao";
import { lugarDe, montarAgora, type CeuDeAgora } from "./agora";

/** O céu deste minuto, visto do fuso do aparelho, com as marcas de quem pergunta. null quando não há o que mostrar. */
export async function lerCeuDeAgora(fuso: string): Promise<CeuDeAgora | null> {
  const s = await obterSessao();
  if (!s || typeof fuso !== "string") return null;
  const [n, m] = await Promise.all([
    s.supabase.from("birth_data").select("lat, lon, fuso_iana").eq("user_id", s.user.id).maybeSingle<{ lat: number; lon: number; fuso_iana: string }>(),
    s.supabase.from("charts").select("dados").eq("user_id", s.user.id).maybeSingle<{ dados: Mapa }>(),
  ]);
  const lugar = lugarDe(fuso, n.data && { lat: n.data.lat, lon: n.data.lon, fuso: n.data.fuso_iana });
  return lugar && m.data ? montarAgora(new Date(), fuso, lugar, m.data.dados) : null;
}
