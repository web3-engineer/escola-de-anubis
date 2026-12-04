"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigirAdmin } from "@/lib/sessao";

/** Marca o pedido como resolvido e apaga contato e mensagem (RLS: só admin ativo). */
export async function resolverPedido(id: string): Promise<void> {
  const s = await exigirAdmin();
  const v = z.string().uuid().safeParse(id);
  if (!v.success) return;
  const { error } = await s.supabase
    .from("recuperacao_pedidos")
    .update({ resolvido_em: new Date().toISOString(), resolvido_por: s.user.id, contato: null, mensagem: null })
    .eq("id", v.data)
    .is("resolvido_em", null);
  if (error) console.error("resolverPedido", error.code);
  revalidatePath("/admin/membros");
}
