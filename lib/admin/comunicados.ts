"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigirAdmin } from "@/lib/sessao";

const entrada = z.object({ id: z.string().uuid(), titulo: z.string().trim().min(1).max(120), corpo: z.string().trim().min(1).max(1000) });
export async function enviarComunicado(dados: { id: string; titulo: string; corpo: string }): Promise<{ ok: boolean; total?: number; erro?: string }> {
  const s = await exigirAdmin();
  const validado = entrada.safeParse(dados);
  if (!validado.success) return { ok: false, erro: "Preencha um título e uma mensagem válidos." };
  const { data, error } = await s.supabase.rpc("enviar_comunicado", { p_id: validado.data.id, p_titulo: validado.data.titulo, p_corpo: validado.data.corpo });
  if (error) return { ok: false, erro: "Não foi possível enviar. Tente novamente." };
  revalidatePath("/admin/comunicados");
  revalidatePath("/avisos");
  revalidatePath("/", "layout");
  return { ok: true, total: Number(data) };
}
