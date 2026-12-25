"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ehEstante } from "@/lib/biblioteca/estantes";
import { exigirAdmin, exigirMembro } from "@/lib/sessao";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { apagarArquivosDoLivro, copiarParaEscola, tirarTexto, type Dono } from "./guarda";
import { obraDoLivro } from "./tipos";

type Resultado = { ok: true } | { ok: false; erro: string };
const Id = z.uuid();
const Estante = z.string().refine(ehEstante);
const Nome = z.object({ id: Id, titulo: z.string().trim().min(1).max(200), autor: z.string().trim().max(160), estante: Estante.optional() });

/** De quem é o livro, se esta pessoa pode mexer nele: o próprio, ou o da Escola quando ela é admin. */
async function donoQueEuCuido(s: Awaited<ReturnType<typeof exigirMembro>>, id: string): Promise<Dono | undefined> {
  const { data } = await s.supabase.from("livros_pessoais").select("user_id").eq("id", id).maybeSingle<{ user_id: string | null }>();
  if (data?.user_id === s.user.id) return s.user.id;
  return data?.user_id === null && s.perfil.papel === "admin" && !s.perfil.suspenso ? null : undefined;
}
const mudouABiblioteca = () => {
  revalidatePath("/biblioteca");
  revalidatePath("/admin/livros");
};

export async function renomearLivro(e: z.input<typeof Nome>): Promise<Resultado> {
  const s = await exigirMembro();
  const v = Nome.safeParse(e);
  if (!v.success) return { ok: false, erro: "O livro precisa de um título." };
  const { id, titulo, autor, estante } = v.data;
  const dono = await donoQueEuCuido(s, id);
  if (dono === undefined) return { ok: false, erro: "Não consegui guardar o nome agora." };
  const { data, error } = await s.supabase.from("livros_pessoais").update({ titulo, autor, ...(dono === null && estante ? { estante } : {}) }).eq("id", id).select("id");
  if (error || !data?.length) return { ok: false, erro: "Não consegui guardar o nome agora." };
  revalidatePath(`/biblioteca/textos/${obraDoLivro(id)}`);
  mudouABiblioteca();
  return { ok: true };
}

/** Tira o livro da Biblioteca, com o texto e os áudios. As notas do caderno sobre ele ficam. */
export async function apagarLivro(id: string): Promise<Resultado> {
  const s = await exigirMembro();
  if (!Id.safeParse(id).success) return { ok: false, erro: "Livro inválido." };
  const dono = await donoQueEuCuido(s, id);
  if (dono === undefined) return { ok: false, erro: "Não consegui tirar o livro agora." };
  const { data, error } = await s.supabase.from("livros_pessoais").delete().eq("id", id).select("id");
  if (error || !data?.length) return { ok: false, erro: "Não consegui tirar o livro agora." };
  await apagarArquivosDoLivro(dono, id).catch((e: unknown) => console.error("Livro:", e instanceof Error ? e.message : "falha"));
  mudouABiblioteca();
  return { ok: true };
}

/** O admin dá à Escola um livro que tinha posto só para si: ele passa para a Biblioteca de todos, com o mesmo endereço. */
export async function darLivroAEscola(id: string, estante: string): Promise<Resultado> {
  const s = await exigirAdmin();
  if (!Id.safeParse(id).success || !ehEstante(estante)) return { ok: false, erro: "Escolha a estante do livro." };
  if ((await donoQueEuCuido(s, id)) !== s.user.id) return { ok: false, erro: "Este livro não está na sua estante." };
  try {
    await copiarParaEscola(s.user.id, id);
  } catch (e) {
    console.error("Livro:", e instanceof Error ? e.message : "falha");
    return { ok: false, erro: "Não consegui pôr o livro na Biblioteca agora. Tente de novo." };
  }
  const { data, error } = await criarClienteAdmin().from("livros_pessoais").update({ user_id: null, estante }).eq("id", id).eq("user_id", s.user.id).select("id");
  if (error || !data?.length) {
    await tirarTexto(null, id).catch(() => {});
    return { ok: false, erro: error?.code === "23505" ? "Este livro já está na Biblioteca da Escola." : "Não consegui pôr o livro na Biblioteca agora. Tente de novo." };
  }
  await tirarTexto(s.user.id, id).catch(() => {});
  revalidatePath(`/biblioteca/textos/${obraDoLivro(id)}`);
  mudouABiblioteca();
  return { ok: true };
}
