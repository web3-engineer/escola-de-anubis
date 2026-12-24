"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { apagarMidia } from "@/lib/midia/disco";
import { exigirMembro } from "@/lib/sessao";
import { espectadores, storiesDe } from "./consultas";
import { MAX_LEGENDA, type Espectador, type Story } from "./tipos";

const Novo = z.object({ legenda: z.string().trim().max(MAX_LEGENDA), peca: z.union([z.object({ foto: z.string().max(200) }), z.object({ midia: z.uuid() })]) });

/** Publica por 24 horas. O banco confere de quem é o arquivo, a duração do vídeo e o limite por pessoa. */
export async function publicarStory(peca: { foto: string } | { midia: string }, legenda: string): Promise<{ erro?: string }> {
  const s = await exigirMembro();
  const v = Novo.safeParse({ peca, legenda });
  if (!v.success) return { erro: `A legenda pode ter até ${MAX_LEGENDA} letras.` };
  const p = v.data.peca;
  const { error } = await s.supabase.from("stories").insert({ autor: s.user.id, legenda: v.data.legenda, ...("foto" in p ? { foto: p.foto } : { midia_id: p.midia }) });
  if (error) return { erro: error.message.includes("muitos stories") ? "Você já tem 30 stories no ar. Apague um ou espere as 24 horas." : s.perfil.suspenso ? "Sua conta está suspensa e não pode publicar." : "Não consegui publicar. Tente de novo." };
  revalidatePath("/", "layout");
  return {};
}

export async function apagarStory(id: string): Promise<{ erro?: string }> {
  const s = await exigirMembro();
  if (!z.uuid().safeParse(id).success) return { erro: "Este story não existe mais." };
  const { data, error } = await s.supabase.from("stories").delete().eq("id", id).eq("autor", s.user.id).select("foto, midia_id").maybeSingle<{ foto: string | null; midia_id: string | null }>();
  if (error || !data) return { erro: "Não consegui apagar. Tente de novo." };
  if (data.foto) await s.supabase.storage.from("fotos").remove([data.foto]);
  if (data.midia_id) await apagarMidia(s.user.id, data.midia_id);
  revalidatePath("/", "layout");
  return {};
}

/** Marca como visto; com `gostei`, guarda também o coração. */
export async function verStory(id: string, gostei?: boolean): Promise<{ ok: boolean }> {
  const s = await exigirMembro();
  if (!z.uuid().safeParse(id).success) return { ok: false };
  const { error } = await s.supabase.rpc("story_ver", { p_story: id, p_gostei: gostei ?? null });
  return { ok: !error };
}

export async function lerStories(autor: string): Promise<Story[]> {
  const s = await exigirMembro();
  return z.uuid().safeParse(autor).success ? storiesDe(s, autor) : [];
}

export async function quemViu(id: string): Promise<Espectador[]> {
  const s = await exigirMembro();
  return z.uuid().safeParse(id).success ? espectadores(s, id) : [];
}
