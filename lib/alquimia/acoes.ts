"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { exigirMembro } from "@/lib/sessao";

export type EstadoCandidatura = { erro?: string; valores?: Record<string, string> };

const Candidatura = z.object({
  motivacao: z.string().trim().min(20, "Conte com pelo menos 20 caracteres por que você quer estudar aqui.").max(3000),
  trilhas: z.array(z.enum(["a", "b"])).min(1, "Escolha ao menos uma sala."),
});

export async function enviarCandidatura(_: EstadoCandidatura, form: FormData): Promise<EstadoCandidatura> {
  const s = await exigirMembro();
  const valores = Object.fromEntries([...form.entries()].filter((e): e is [string, string] => typeof e[1] === "string"));
  if (form.get("maior18") !== "on") return { erro: "A Alquimia é só para maiores de 18 anos.", valores };
  if (form.get("termo") !== "on") return { erro: "Para entrar, aceite o Termo da Alquimia.", valores };
  const r = Candidatura.safeParse({ motivacao: form.get("motivacao"), trilhas: form.getAll("trilhas") });
  if (!r.success) return { erro: r.error.issues[0]?.message, valores };
  if (s.perfil.alquimia_status === "pendente" || s.perfil.alquimia_status === "aprovado") redirect("/alquimia");
  if (s.perfil.alquimia_status === "recusado") await s.supabase.from("alquimia_applications").delete().eq("user_id", s.user.id);
  const { error } = await s.supabase.from("alquimia_applications").insert({ user_id: s.user.id, motivacao: r.data.motivacao, trilhas: r.data.trilhas, maior_18: true });
  if (error) return { erro: "Não consegui enviar a candidatura. Tente de novo.", valores };
  revalidatePath("/alquimia");
  redirect("/alquimia");
}
