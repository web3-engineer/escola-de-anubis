"use server";

import { DateTime } from "luxon";
import { revalidatePath } from "next/cache";
import { obterSessao } from "@/lib/sessao";
import { criarClienteAdmin } from "@/lib/supabase/admin";

const DESTINO = "/instalar";

/**
 * Deixa no sino o convite para instalar o app, uma única vez por pessoa (lido ou não, não volta).
 * Tipo `comunicado`: os outros têm limite de um por dia no banco e colidiriam com o aviso da frase de recuperação.
 */
export async function avisarInstalar(): Promise<void> {
  const s = await obterSessao();
  if (!s || s.perfil.rito_etapa !== "completo" || s.perfil.suspenso) return;
  const admin = criarClienteAdmin();
  const { data, error } = await admin.from("notificacoes").select("id").eq("user_id", s.user.id).eq("href", DESTINO).limit(1);
  if (error || data.length > 0) return;
  const { error: erroGravar } = await admin.from("notificacoes").insert({
    user_id: s.user.id,
    tipo: "comunicado",
    titulo: "Leve a Escola com você",
    corpo: "Instale o app: ele abre em tela cheia, direto da sua tela inicial.",
    href: DESTINO,
    dia: DateTime.now().setZone("America/Sao_Paulo").toISODate()!,
  });
  if (erroGravar) console.error("[avisos] convite para instalar", erroGravar.code);
  else revalidatePath("/", "layout");
}

/** O app já está instalado neste aparelho: o convite, se existir, deixa de contar no sino. */
export async function conviteInstalarCumprido(): Promise<void> {
  const s = await obterSessao();
  if (!s) return;
  const { data } = await s.supabase
    .from("notificacoes")
    .update({ lida_em: new Date().toISOString() })
    .eq("user_id", s.user.id)
    .eq("href", DESTINO)
    .is("lida_em", null)
    .select("id");
  if (data?.length) revalidatePath("/", "layout");
}
