"use server";

import { revalidatePath } from "next/cache";
import { exigirMembro } from "@/lib/sessao";

export type Estado = { erro?: string; sucesso?: boolean };
export async function publicar(_: Estado, f: FormData): Promise<Estado> {
  const s = await exigirMembro();
  const sala = String(f.get("sala") ?? "");
  const texto = String(f.get("texto") ?? "").trim();
  if (!texto || texto.length > 8000) return { erro: "Escreva uma publicação de até 8.000 caracteres." };
  const { error } = await s.supabase.from("salas_aula_posts").insert({ sala_id: sala, autor: s.user.id, texto });
  if (error) return { erro: "Não foi possível publicar. Confira seu acesso à sala e tente novamente." };
  revalidatePath("/escola");
  return { sucesso: true };
}
export async function responder(_: Estado, f: FormData): Promise<Estado> {
  const s = await exigirMembro();
  const post = String(f.get("post") ?? "");
  const texto = String(f.get("texto") ?? "").trim();
  if (!texto || texto.length > 2000) return { erro: "Escreva uma resposta de até 2.000 caracteres." };
  const { error } = await s.supabase.from("salas_aula_respostas").insert({ post_id: post, autor: s.user.id, texto });
  if (error) return { erro: "Não foi possível enviar a resposta. Confira seu acesso à sala e tente novamente." };
  revalidatePath("/escola");
  return { sucesso: true };
}
export async function matricular(_: Estado, f: FormData): Promise<Estado> {
  const s = await exigirMembro();
  const sala = String(f.get("sala") ?? "");
  const nome = String(f.get("codinome") ?? "").trim();
  if (!nome || nome.length > 100) return { erro: "Informe o codinome do aluno." };
  const { data, error } = await s.supabase.rpc("matricular_na_sala_aula", { sala, nome });
  if (error || !data) return { erro: "Não encontrei esse membro ou você não tem acesso à turma." };
  revalidatePath("/escola");
  return { sucesso: true };
}
