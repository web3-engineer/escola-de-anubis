"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { exigirMembro } from "@/lib/sessao";
import { provasMarcadas } from "./consultas";
import { normalizarCapitulo, podePesar } from "./estado";
import { provaExiste } from "./portas";

/** Marca ou desmarca uma prova da porta atual. Provas de outras portas não se marcam. */
export async function marcarProva(prova: string, feito: boolean): Promise<{ ok: boolean; erro?: string }> {
  const s = await exigirMembro();
  const capitulo = normalizarCapitulo(s.perfil.capitulo);
  if (!provaExiste(capitulo, prova)) return { ok: false, erro: "Essa prova não é da sua porta." };
  const tabela = s.supabase.from("caminho_provas");
  const { error } = feito
    ? await tabela.upsert({ user_id: s.user.id, capitulo, prova }, { onConflict: "user_id,capitulo,prova", ignoreDuplicates: true })
    : await tabela.delete().eq("user_id", s.user.id).eq("capitulo", capitulo).eq("prova", prova);
  if (error) return { ok: false, erro: "Não consegui guardar agora. Tente de novo." };
  revalidatePath("/caminho");
  revalidatePath("/templo");
  return { ok: true };
}

export type EstadoPesagem = { erro?: string; respostas?: string[] };

const Respostas = z.array(z.string().trim().min(1).max(1500)).length(3);

function mensagem(msg: string): string {
  if (msg.includes("caminho_fora_de_lugar") || msg.includes("caminho_ja_atravessada")) return "Esta porta já foi atravessada. Volte ao caminho para ver onde você está.";
  if (msg.includes("caminho_nao_autorizado")) return "Termine o rito de entrada para seguir o caminho.";
  return "Não consegui registrar a pesagem agora. Suas respostas continuam aqui; tente de novo.";
}

/** A Pesagem do Coração: grava as três respostas e abre a porta seguinte. */
export async function atravessar(_: EstadoPesagem, form: FormData): Promise<EstadoPesagem> {
  const s = await exigirMembro();
  const de = normalizarCapitulo(s.perfil.capitulo);
  const brutas = [0, 1, 2].map((i) => String(form.get(`r${i}`) ?? ""));
  const v = Respostas.safeParse(brutas);
  if (!v.success) return { erro: "Responda às três perguntas (até 1.500 caracteres cada).", respostas: brutas };
  if (Number(form.get("de")) !== de) return { erro: mensagem("caminho_fora_de_lugar"), respostas: brutas };
  if (!podePesar(de, await provasMarcadas(s.supabase, s.user.id, de))) return { erro: "Cumpra as três provas desta porta antes da pesagem.", respostas: brutas };

  const { error } = await s.supabase.rpc("caminho_atravessar", { de, respostas: v.data });
  if (error) return { erro: mensagem(error.message), respostas: brutas };

  revalidatePath("/caminho");
  revalidatePath("/templo");
  redirect(`/caminho?atravessou=${de}`);
}
