"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { exigirAdmin, exigirMembro } from "@/lib/sessao";
import { idYoutube } from "./youtube";
import { videosCanal } from "./consultas";

const schema = z.object({ id: z.union([z.literal(""), z.string().uuid()]), titulo: z.string().trim().min(1).max(120), descricao: z.string().trim().max(400), conteudo: z.string().trim().max(30000), tipo: z.enum(["curso", "leitura", "video", "transmissao"]), ordem: z.coerce.number().int().min(-10000).max(10000) });
export async function salvarModulo(form: FormData): Promise<void> {
  const s = await exigirAdmin();
  if (s.perfil.suspenso) throw new Error("Acesso indisponível.");
  const validado = schema.safeParse(Object.fromEntries(["id", "titulo", "descricao", "conteudo", "tipo", "ordem"].map((k) => [k, String(form.get(k) ?? "")] )));
  const link = String(form.get("youtube") ?? "").trim();
  const video = link ? idYoutube(link) : null;
  if (!validado.success || (link && !video) || (validado.success && ["video", "transmissao"].includes(validado.data.tipo) && !video)) redirect("/admin/estudos?erro=campos");
  const { id, ...dados } = validado.data;
  const row = { ...dados, youtube_id: video, publicado: form.get("publicado") === "on", atualizado_em: new Date().toISOString() };
  const resultado = id ? await s.supabase.from("estudo_modulos").update(row).eq("id", id) : await s.supabase.from("estudo_modulos").insert(row);
  if (resultado.error) redirect("/admin/estudos?erro=salvar");
  revalidatePath("/forum");
  revalidatePath("/admin/estudos");
  redirect("/admin/estudos?salvo=1");
}

export async function abrirVideo(form: FormData): Promise<void> {
  const s = await exigirMembro();
  const id = String(form.get("id") ?? "");
  const videos = await videosCanal();
  if (!videos.some((v) => v.id === id)) redirect("/forum#videos");
  await s.supabase.from("youtube_videos_lidos").upsert({ user_id: s.user.id, video_id: id }, { onConflict: "user_id,video_id", ignoreDuplicates: true });
  revalidatePath("/", "layout");
  redirect(`/forum?video=${id}#videos`);
}
