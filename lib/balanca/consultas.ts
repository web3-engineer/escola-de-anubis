import "server-only";
import { DateTime } from "luxon";
import type { criarClienteServidor } from "@/lib/supabase/servidor";
import type { Pesagem } from "./acoes";

type Sb = Awaited<ReturnType<typeof criarClienteServidor>>;

const COLUNAS = "id, dia, ciclo_pos, respostas, leitura, leituras_no_dia";

/**
 * A pesagem mais recente da pessoa (o cliente decide se é "de hoje" pelo fuso do aparelho), com `criado_em` para a
 * regra das 12 horas entre pesagens novas.
 */
export async function ultimaPesagem(sb: Sb): Promise<(Pesagem & { criado_em: string }) | null> {
  const { data } = await sb.from("pesagens").select(`${COLUNAS}, criado_em`).order("dia", { ascending: false }).limit(1);
  return (data?.[0] as (Pesagem & { criado_em: string }) | undefined) ?? null;
}

/** Quantas pesagens a pessoa já fez (define a posição no ciclo). */
export async function pesagensFeitas(sb: Sb): Promise<number> {
  const { data } = await sb.rpc("balanca_pesagens_feitas");
  return typeof data === "number" ? data : 0;
}

/** Pesagens dos últimos `dias` dias, da mais nova para a mais antiga (com o fuso de cada uma: "hoje" é o dela). */
export async function listarPesagens(sb: Sb, dias: number): Promise<(Pesagem & { fuso_iana: string })[]> {
  const desde = DateTime.now().setZone("America/Sao_Paulo").minus({ days: dias }).toISODate()!;
  const { data } = await sb.from("pesagens").select(`${COLUNAS}, fuso_iana`).gte("dia", desde).order("dia", { ascending: false });
  return (data ?? []) as (Pesagem & { fuso_iana: string })[];
}
