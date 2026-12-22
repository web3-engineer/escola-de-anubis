import "server-only";
import { criarClienteAdmin } from "@/lib/supabase/admin";

/** Se a pessoa já tem frase de recuperação (a tabela só é legível pelo servidor). Na dúvida, diz que sim: não insiste. */
export async function temFrase(id: string): Promise<boolean> {
  const { data, error } = await criarClienteAdmin().from("recuperacao_frases").select("user_id").eq("user_id", id).maybeSingle();
  return Boolean(error || data);
}
