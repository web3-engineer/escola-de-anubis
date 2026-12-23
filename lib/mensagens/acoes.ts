"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { enviarAvisosPendentes } from "@/lib/avisos/pendentes";
import { exigirMembro } from "@/lib/sessao";
import { lerMensagens } from "./consultas";
import { erroDeEnvio, MAX_MENSAGEM, type Mensagem } from "./tipos";

const Envio = z.object({ para: z.uuid(), texto: z.string().trim().min(1).max(MAX_MENSAGEM) });

/** Envia e chama o aparelho da outra pessoa (se ela não está com a conversa aberta). As regras moram no banco. */
export async function enviarMensagem(para: string, texto: string): Promise<{ erro: string } | { mensagem: Mensagem }> {
  const s = await exigirMembro();
  const v = Envio.safeParse({ para, texto });
  if (!v.success) return { erro: erroDeEnvio("tamanho") };
  const { data, error } = await s.supabase.rpc("mensagem_enviar", { p_para: v.data.para, p_texto: v.data.texto }).single<{ id: string; conversa_id: string; criada_em: string }>();
  if (error || !data) return { erro: erroDeEnvio(error?.message) };
  after(() => enviarAvisosPendentes(new Date(), [v.data.para]).catch((e) => console.error("Aviso de mensagem:", e instanceof Error ? e.message : "falha no envio")));
  return { mensagem: { ...data, autor: s.user.id, texto: v.data.texto } };
}

export async function mensagensAnteriores(conversa: string, antes: string): Promise<Mensagem[]> {
  const s = await exigirMembro();
  if (!z.uuid().safeParse(conversa).success || !z.iso.datetime({ offset: true }).safeParse(antes).success) return [];
  return lerMensagens(s, conversa, antes);
}

export async function responderPedido(conversa: string, aceitar: boolean): Promise<{ ok: boolean }> {
  const s = await exigirMembro();
  const { data } = await s.supabase.rpc("conversa_responder", { p_conversa: conversa, p_aceitar: aceitar });
  revalidatePath("/", "layout");
  return { ok: data === true };
}
