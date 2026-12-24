"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigirMembro } from "@/lib/sessao";
import { apagarArquivosDoLivro } from "./guarda";
import { obraDoLivro } from "./tipos";

type Resultado = { ok: true } | { ok: false; erro: string };
const Id = z.uuid();
const Nome = z.object({ id: Id, titulo: z.string().trim().min(1).max(200), autor: z.string().trim().max(160) });

export async function renomearLivro(e: z.infer<typeof Nome>): Promise<Resultado> {
  const s = await exigirMembro();
  const v = Nome.safeParse(e);
  if (!v.success) return { ok: false, erro: "O livro precisa de um título." };
  const { data, error } = await s.supabase.from("livros_pessoais").update({ titulo: v.data.titulo, autor: v.data.autor }).eq("id", v.data.id).eq("user_id", s.user.id).select("id");
  if (error || !data?.length) return { ok: false, erro: "Não consegui guardar o nome agora." };
  revalidatePath(`/biblioteca/textos/${obraDoLivro(v.data.id)}`);
  return { ok: true };
}

/** Tira o livro da Biblioteca, com o texto e os áudios. As notas do caderno sobre ele ficam. */
export async function apagarLivro(id: string): Promise<Resultado> {
  const s = await exigirMembro();
  if (!Id.safeParse(id).success) return { ok: false, erro: "Livro inválido." };
  const { data, error } = await s.supabase.from("livros_pessoais").delete().eq("id", id).eq("user_id", s.user.id).select("id");
  if (error || !data?.length) return { ok: false, erro: "Não consegui tirar o livro agora." };
  await apagarArquivosDoLivro(s.user.id, id).catch((e: unknown) => console.error("Livro:", e instanceof Error ? e.message : "falha"));
  revalidatePath("/biblioteca");
  return { ok: true };
}
