import "server-only";
import { DateTime } from "luxon";
import type { criarClienteServidor } from "@/lib/supabase/servidor";
import type { Tiragem } from "./acoes";

type Sb = Awaited<ReturnType<typeof criarClienteServidor>>;

const COLUNAS = "id, dia, carta, invertida, ceu, nota, pratica_concluida, criado_em";

/** A tiragem mais recente da pessoa (o cliente decide se é "de hoje" pelo fuso do aparelho). */
export async function ultimaTiragem(sb: Sb): Promise<Tiragem | null> {
  const { data } = await sb.from("ritual_tiragens").select(COLUNAS).order("dia", { ascending: false }).order("criado_em", { ascending: false }).limit(1);
  return (data?.[0] as Tiragem | undefined) ?? null;
}

/** Tiragens, da mais nova para a mais antiga. */
export async function listarTiragens(sb: Sb, limite = 120): Promise<Tiragem[]> {
  const { data } = await sb.from("ritual_tiragens").select(COLUNAS).order("dia", { ascending: false }).order("criado_em", { ascending: false }).limit(limite);
  return (data ?? []) as Tiragem[];
}

/** Datas ("YYYY-MM-DD") em que houve ritual dentro de um mês ("YYYY-MM"). */
export async function diasComRitualNoMes(sb: Sb, mes: string): Promise<string[]> {
  const inicio = `${mes}-01`;
  const fim = DateTime.fromISO(inicio).plus({ months: 1 }).toISODate()!;
  const { data } = await sb.from("ritual_tiragens").select("dia").gte("dia", inicio).lt("dia", fim);
  return (data ?? []).map((l) => (l as { dia: string }).dia);
}

/** Para o códice: número da carta → datas em que saiu (da mais recente para a mais antiga). */
export async function cartasTiradas(sb: Sb): Promise<Map<number, string[]>> {
  const mapa = new Map<number, string[]>();
  for (const t of await listarTiragens(sb, 1000)) {
    const datas = mapa.get(t.carta) ?? [];
    // A mesma carta pode sair mais de uma vez no dia: a data aparece uma vez só.
    if (!datas.includes(t.dia)) mapa.set(t.carta, [...datas, t.dia]);
  }
  return mapa;
}
