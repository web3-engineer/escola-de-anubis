"use server";

import { createHash } from "node:crypto";
import { DateTime } from "luxon";
import { revalidatePath } from "next/cache";
import { obterSessao } from "@/lib/sessao";
import { criarClienteAdmin } from "@/lib/supabase/admin";

const DESTINO = "/instalar";

/** O mesmo id sempre, para a mesma pessoa: a chave primária garante um convite só, mesmo com duas abas ao mesmo tempo. */
function idDoConvite(pessoa: string): string {
  const h = createHash("sha256").update(`instalar:${pessoa}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-8${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

/**
 * Deixa no sino o convite para instalar o app, uma única vez por pessoa (lido ou não, não volta).
 * Tipo `comunicado`: os outros têm limite de um por dia no banco e colidiriam com o aviso da frase de recuperação.
 */
export async function avisarInstalar(): Promise<void> {
  const s = await obterSessao();
  if (!s || s.perfil.rito_etapa !== "completo" || s.perfil.suspenso) return;
  const admin = criarClienteAdmin();
  const { error } = await admin.from("notificacoes").insert({
    id: idDoConvite(s.user.id),
    user_id: s.user.id,
    tipo: "comunicado",
    titulo: "Leve a Escola com você",
    corpo: "Instale o app: ele abre em tela cheia, direto da sua tela inicial.",
    href: DESTINO,
    dia: DateTime.now().setZone("America/Sao_Paulo").toISODate()!,
  });
  if (error?.code === "23505") return; // já foi deixado
  if (error) throw new Error(`[avisos] convite para instalar: ${error.code}`); // o aparelho tenta de novo na próxima visita
  revalidatePath("/", "layout");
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
