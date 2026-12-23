import "server-only";
import { DateTime } from "luxon";
import { videosNaoLidos } from "@/lib/estudos/consultas";
import { montarPendencias, type Pendencias } from "./areas";
import type { criarClienteServidor } from "@/lib/supabase/servidor";

type Sb = Awaited<ReturnType<typeof criarClienteServidor>>;

export type AvisoLinha = { id: string; tipo: string; titulo: string; corpo: string; href: string | null; criada_em: string; lida_em: string | null };

/** O que a pessoa ainda não viu, para o sino e para as bolinhas de cada área. */
export async function lerPendencias(sb: Sb): Promise<Pendencias> {
  const [{ data }, videos] = await Promise.all([sb.from("notificacoes").select("href").is("lida_em", null).order("criada_em", { ascending: false }).limit(200), videosNaoLidos(sb)]);
  return montarPendencias(((data ?? []) as { href: string | null }[]).map((n) => n.href), videos.length);
}

/** Avisos da caixa, do mais novo para o mais antigo. */
export async function listarAvisos(sb: Sb, limite = 60): Promise<AvisoLinha[]> {
  const { data } = await sb.from("notificacoes").select("id, tipo, titulo, corpo, href, criada_em, lida_em").neq("tipo", "mensagem").order("criada_em", { ascending: false }).limit(limite);
  return (data ?? []) as AvisoLinha[];
}

/** O fuso que o aparelho informou ao ligar o lembrete (ou o de São Paulo, o padrão do público da Escola). */
export async function fusoDoMembro(sb: Sb): Promise<string> {
  const { data } = await sb.from("notificacao_preferencias").select("fuso_iana").maybeSingle<{ fuso_iana: string }>();
  return data?.fuso_iana ?? "America/Sao_Paulo";
}

/** "hoje às 09:00", "ontem" ou "dd/MM", sempre no dia local da pessoa. */
export function formatarAviso(
  a: { criada_em: string; titulo: string; corpo: string; href: string | null },
  agora: Date,
  fuso = "America/Sao_Paulo",
): { quando: string; titulo: string; corpo: string; href: string | null } {
  const criada = DateTime.fromISO(a.criada_em).setZone(fuso);
  const dias = Math.round(DateTime.fromJSDate(agora).setZone(fuso).startOf("day").diff(criada.startOf("day"), "days").days);
  const quando = dias <= 0 ? `hoje às ${criada.toFormat("HH:mm")}` : dias === 1 ? "ontem" : criada.toFormat("dd/LL");
  return { quando, titulo: a.titulo, corpo: a.corpo, href: a.href };
}
