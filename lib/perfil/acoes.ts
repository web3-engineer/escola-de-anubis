"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirMembro, obterSessao } from "@/lib/sessao";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { encerrarLivesDe } from "@/lib/live/servidor";
import { apagarDono } from "@/lib/midia/disco";
import { obraDoLivro } from "@/lib/livros/tipos";
import { apagarAudios } from "@/lib/voz/guardado";
import { confirmou } from "./confirmar";

const CAMPOS = ["sol", "lua", "asc", "capitulo"] as const;

export async function atualizarVisibilidade(form: FormData) {
  const s = await exigirMembro();
  const visibilidade = Object.fromEntries(CAMPOS.map((c) => [c, form.get(c) === "on"]));
  await s.supabase.from("profiles").update({ visibilidade }).eq("id", s.user.id);
  revalidatePath("/perfil");
}

export async function sair() {
  const s = await obterSessao();
  if (!s) redirect("/");
  await s.supabase.auth.signOut();
  redirect("/");
}

export type EstadoApagar = { erro?: string };

/** Apaga tudo: fotos do Storage, vídeos, áudios e livros do servidor e o usuário do Auth (o resto sai em cascata). */
export async function apagarConta(_: EstadoApagar, form: FormData): Promise<EstadoApagar> {
  // Qualquer conta logada pode se apagar, mesmo quem parou no meio do rito (LGPD).
  const s = await obterSessao();
  if (!s) redirect("/");
  if (!confirmou(form.get("confirmacao"))) return { erro: "Digite APAGAR para confirmar." };
  const admin = criarClienteAdmin();
  await encerrarLivesDe(s.user.id).catch(() => {});
  const { data: arquivos } = await admin.storage.from("fotos").list(s.user.id, { limit: 1000 });
  if (arquivos?.length) await admin.storage.from("fotos").remove(arquivos.map((a) => `${s.user.id}/${a.name}`));
  const vende = `vendedores/${s.user.id}`;
  const { data: produtos } = await admin.storage.from("loja").list(vende, { limit: 1000 });
  if (produtos?.length) await admin.storage.from("loja").remove(produtos.map((a) => `${vende}/${a.name}`));
  const { data: livros } = await admin.from("livros_pessoais").select("id").eq("user_id", s.user.id);
  const { error } = await admin.auth.admin.deleteUser(s.user.id);
  if (error) return { erro: "Não consegui apagar a conta agora. Tente de novo ou fale com o cuidador da Escola." };
  // Se o disco falhar agora, a faxina de mídias leva depois: a conta já não existe.
  await apagarDono(s.user.id).catch(() => {});
  for (const l of livros ?? []) await apagarAudios(obraDoLivro(l.id as string)).catch(() => {});
  await s.supabase.auth.signOut();
  redirect("/");
}
