import Anthropic from "@anthropic-ai/sdk";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { escreverRascunho } from "./escrever";

const LIMITE_MS = 6 * 60_000;

/** Reserva a vez no banco. Null: já há um hoje, um sendo escrito, ou não existe a conta A Testemunha. */
export async function reservarRascunho(automatico: boolean): Promise<{ id: string | null; limite?: true }> {
  const { data, error } = await criarClienteAdmin().rpc("reservar_rascunho", { p_automatico: automatico });
  if (error?.code === "P0001") return { id: null, limite: true };
  if (error) throw error;
  return { id: data as string | null };
}

/** Escreve o rascunho já reservado e o deixa esperando leitura. Nunca publica. */
export async function escreverReservado(id: string, agora: Date): Promise<void> {
  const sb = criarClienteAdmin();
  try {
    if (!process.env.ANTHROPIC_API_KEY) throw new Error("Falta a chave da Anthropic.");
    const { data } = await sb.from("testemunha_rascunhos").select("texto").eq("estado", "publicado").order("criado_em", { ascending: false }).limit(5);
    const r = await escreverRascunho({ cliente: new Anthropic({ maxRetries: 2 }), agora, anteriores: ((data ?? []) as { texto: string }[]).map((l) => l.texto), sinal: AbortSignal.timeout(LIMITE_MS) });
    const { error } = await sb.rpc("guardar_rascunho", { p_id: id, p_texto: r.texto, p_fontes: r.fontes, p_entrada: r.tokensEntrada, p_saida: r.tokensSaida });
    if (error) throw new Error(error.message);
  } catch (e) {
    await sb.from("testemunha_rascunhos").update({ estado: "falhou" }).eq("id", id).eq("estado", "escrevendo");
    throw e;
  }
}
