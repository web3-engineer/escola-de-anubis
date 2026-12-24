import "server-only";
import { listarVerbetes } from "@/lib/biblioteca/carregar";
import type { Abertura } from "@/components/oraculo/Chat";
import { aberturaDoDia, fiosSoltos, trocasAnteriores } from "@/lib/oraculo/lembranca";
import type { exigirMembro } from "@/lib/sessao";

type Sessao = Awaited<ReturnType<typeof exigirMembro>>;

export const mapaVerbetes = () => Object.fromEntries(listarVerbetes().map((v) => [v.slug, v.titulo]));

export async function restantesHoje(s: Sessao) {
  const { data } = await s.supabase.rpc("restantes_hoje");
  return data === -1 || data === null ? null : (data as number);
}

/** Anúbis fala primeiro: retoma a pergunta que deixou na última conversa ou traz a do dia. */
export async function abertura(s: Sessao): Promise<Abertura> {
  const [fio] = fiosSoltos(await trocasAnteriores(s.supabase).catch(() => []), 1);
  return fio ? { pergunta: fio.pergunta, conversa: fio.conversa } : { pergunta: aberturaDoDia(new Date()) };
}

export async function listarConversas(s: Sessao) {
  const { data } = await s.supabase.from("oracle_threads").select("id, titulo, atualizado_em").order("atualizado_em", { ascending: false }).limit(30);
  return (data ?? []) as { id: string; titulo: string; atualizado_em: string }[];
}
