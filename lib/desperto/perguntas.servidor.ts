import "server-only";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { perguntasGuardadas, type Pergunta } from "./perguntas";

export const CHAVE_PERGUNTAS = "rito_perguntas";

/** As perguntas que o rito faz agora; lança se o banco falhar (as de fábrica no lugar enganariam o admin). `config` só é legível por admin (RLS): quem está no rito lê pelo servidor. */
export async function lerPerguntas(): Promise<Pergunta[]> {
  const { data, error } = await criarClienteAdmin().from("config").select("valor").eq("chave", CHAVE_PERGUNTAS).maybeSingle<{ valor: string }>();
  if (error) throw new Error(`[rito] ler perguntas: ${error.code}`);
  return perguntasGuardadas(data?.valor);
}
