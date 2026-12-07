"use server";

import { revalidatePath } from "next/cache";
import { exigirMembro } from "@/lib/sessao";
import { dataEmSaoPaulo } from "@/lib/templo/dia";

export type EstadoConvite = { erro?: string; codigo?: string };

const CODIGO = /^ANUBIS-[A-Z0-9]{12}$/;

const semSaldo = (ano: number) =>
  `Seus 12 convites de ${ano} estão em uso. Um convite que expirar ou for cancelado sem uso volta para você, e os 12 renovam em 1º de janeiro.`;

/** Gera um convite do membro; o limite de 12 por ano é conferido no banco. */
export async function gerarConviteMembro(_: EstadoConvite, form: FormData): Promise<EstadoConvite> {
  const s = await exigirMembro();
  const nota = String(form.get("nota") ?? "").slice(0, 120);
  const { data, error } = await s.supabase.rpc("convite_criar", { nota });
  if (error || typeof data !== "string") {
    if (error?.message?.includes("convite_sem_saldo")) {
      return { erro: semSaldo(dataEmSaoPaulo(new Date()).ano) };
    }
    if (error?.message?.includes("convite_nao_autorizado")) return { erro: "Sua conta não pode convidar agora." };
    return { erro: "Não consegui gerar o convite agora. Tente de novo em instantes." };
  }
  revalidatePath("/convites");
  return { codigo: data };
}

/** Cancela um convite do membro ainda não usado (o banco confere de quem é). */
export async function cancelarConviteMembro(codigo: string): Promise<void> {
  if (!CODIGO.test(codigo)) return;
  const s = await exigirMembro();
  await s.supabase.rpc("convite_cancelar", { codigo });
  revalidatePath("/convites");
}
