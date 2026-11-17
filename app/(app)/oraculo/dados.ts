import "server-only";
import { listarVerbetes } from "@/lib/biblioteca/carregar";
import { podePerguntar } from "@/lib/oraculo/limite";
import type { exigirMembro } from "@/lib/sessao";

type Sessao = Awaited<ReturnType<typeof exigirMembro>>;

export const mapaVerbetes = () => Object.fromEntries(listarVerbetes().map((v) => [v.slug, v.titulo]));

export async function restantesHoje(s: Sessao) {
  return (await podePerguntar(s.supabase, s.user.id, s.perfil.papel === "admin")).restantes;
}

export async function listarConversas(s: Sessao) {
  const { data } = await s.supabase.from("oracle_threads").select("id, titulo, atualizado_em").order("atualizado_em", { ascending: false }).limit(30);
  return (data ?? []) as { id: string; titulo: string; atualizado_em: string }[];
}
