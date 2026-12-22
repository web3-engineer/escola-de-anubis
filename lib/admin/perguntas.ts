"use server";

import { revalidatePath } from "next/cache";
import { esquemaPerguntas } from "@/lib/desperto/perguntas";
import { CHAVE_PERGUNTAS } from "@/lib/desperto/perguntas.servidor";
import { exigirAdmin } from "@/lib/sessao";

export type ResultadoPerguntas = { ok: boolean; erro?: string };

/** Publica as perguntas do rito. Valem na hora para quem ainda não respondeu; quem já é membro não muda de capítulo. */
export async function salvarPerguntas(perguntas: unknown): Promise<ResultadoPerguntas> {
  const s = await exigirAdmin();
  const r = esquemaPerguntas.safeParse(perguntas);
  if (!r.success) return { ok: false, erro: r.error.issues[0]?.message ?? "Confira as perguntas." };
  // Pelo cliente do admin: a política "config: admin" do banco confere de novo quem grava.
  const { error } = await s.supabase.from("config").upsert({ chave: CHAVE_PERGUNTAS, valor: JSON.stringify(r.data) }, { onConflict: "chave" });
  if (error) return { ok: false, erro: "Não consegui salvar agora. Tente de novo." };
  revalidatePath("/admin/perguntas");
  return { ok: true };
}
