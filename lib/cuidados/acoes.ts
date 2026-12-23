"use server";

import { revalidatePath } from "next/cache";
import { exigirMembro } from "@/lib/sessao";
import { cuidadosDoDia, ESTUDO, podeSerHoje } from "./cuidados";

/** Marca ou desmarca um cuidado de hoje. O dia vem do aparelho: o servidor não conhece o fuso da pessoa. */
export async function marcarCuidado(dia: string, cuidado: string, feito: boolean): Promise<{ ok: boolean; erro?: string }> {
  const s = await exigirMembro();
  if (!podeSerHoje(dia, new Date())) return { ok: false, erro: "O dia virou. Recarregue a página para ver os cuidados de hoje." };
  if (cuidado !== ESTUDO && !cuidadosDoDia(dia).some((c) => c.id === cuidado)) return { ok: false, erro: "Esse cuidado não é de hoje." };
  const tabela = s.supabase.from("cuidados_feitos");
  const { error } = feito
    ? await tabela.upsert({ user_id: s.user.id, dia, cuidado }, { onConflict: "user_id,dia,cuidado", ignoreDuplicates: true })
    : await tabela.delete().eq("user_id", s.user.id).eq("dia", dia).eq("cuidado", cuidado);
  if (error) return { ok: false, erro: "Não consegui guardar agora. Tente de novo." };
  revalidatePath("/templo");
  return { ok: true };
}
