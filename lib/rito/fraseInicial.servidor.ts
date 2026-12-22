import "server-only";
import type { obterSessao } from "@/lib/sessao";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { podeGerarPrimeiraFrase } from "./fraseInicial";

type Sessao = NonNullable<Awaited<ReturnType<typeof obterSessao>>>;
/** Destino do aviso "Guarde uma frase", deixado ao completar o rito. */
export const AVISO_FRASE = "/conta#frase";

/** Se a pessoa já tem frase de recuperação (a tabela só é legível pelo servidor). null: não deu para saber. */
export async function temFrase(id: string): Promise<boolean | null> {
  const { data, error } = await criarClienteAdmin().from("recuperacao_frases").select("user_id").eq("user_id", id).maybeSingle();
  return error ? null : Boolean(data);
}

/** podeGerarPrimeiraFrase com as datas do servidor. Só o servidor cria avisos: a data deste marca o fim do rito. */
export async function podeGerarAgora(s: Pick<Sessao, "perfil" | "user">): Promise<boolean> {
  if (podeGerarPrimeiraFrase(s.perfil, [s.user.created_at])) return true;
  if (!s.perfil.codinome) return false;
  const { data } = await criarClienteAdmin().from("notificacoes").select("criada_em").eq("user_id", s.user.id).eq("tipo", "conta").eq("href", AVISO_FRASE).order("criada_em", { ascending: false }).limit(1).maybeSingle<{ criada_em: string }>();
  return podeGerarPrimeiraFrase(s.perfil, [data?.criada_em]);
}

/** A pessoa anotou a frase: o aviso deixa de contar. */
export async function cumprirAvisoFrase(id: string): Promise<void> {
  await criarClienteAdmin().from("notificacoes").update({ lida_em: new Date().toISOString() }).eq("user_id", id).eq("href", AVISO_FRASE).is("lida_em", null);
}
