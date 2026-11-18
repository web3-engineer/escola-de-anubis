"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { exigirMembro } from "@/lib/sessao";
import { TIPOS_POST } from "./tipos";

export type EstadoPost = { erro?: string; valores?: Record<string, string> };

const valoresDe = (f: FormData) => Object.fromEntries([...f.entries()].filter((e): e is [string, string] => typeof e[1] === "string"));

const Post = z.object({
  espaco: z.enum(["forum", "alquimia_a", "alquimia_b"]),
  tipo: z.enum(Object.keys(TIPOS_POST) as [keyof typeof TIPOS_POST, ...(keyof typeof TIPOS_POST)[]]),
  texto: z.string().trim().min(1, "Escreva o relato.").max(8000, "O texto passou de 8000 caracteres."),
  ocorrido_em: z.iso.datetime({ offset: true, message: "Data do acontecido inválida." }).optional(),
  local_texto: z.string().trim().max(120).optional(),
  fotos: z.array(z.string()).max(4, "No máximo 4 fotos."),
  caderno: z.record(z.string(), z.string().max(4000)).nullable(),
});

const CAMPOS_CADERNO = ["contexto", "intencao", "setSetting", "sentiu", "deuErrado", "integrou", "referencias"] as const;

export async function criarPost(_: EstadoPost, form: FormData): Promise<EstadoPost> {
  const s = await exigirMembro();
  const espaco = String(form.get("espaco") ?? "forum");
  const caderno =
    form.get("tipo") === "caderno"
      ? Object.fromEntries(CAMPOS_CADERNO.map((k) => [k, String(form.get(`caderno_${k}`) ?? "").trim()]).filter(([, v]) => v))
      : null;
  const r = Post.safeParse({
    espaco,
    tipo: form.get("tipo"),
    texto: form.get("texto") ?? (caderno ? Object.values(caderno).join("\n\n") : ""),
    ocorrido_em: String(form.get("ocorrido_em") ?? "") || undefined,
    local_texto: String(form.get("local_texto") ?? "") || undefined,
    fotos: form.getAll("fotos").map(String).filter(Boolean),
    caderno,
  });
  if (!r.success) return { erro: r.error.issues[0]?.message ?? "Confira o relato.", valores: valoresDe(form) };
  const d = r.data;
  if (d.tipo === "caderno" && d.espaco === "forum") return { erro: "Caderno de pesquisa é só da Alquimia.", valores: valoresDe(form) };
  if (d.fotos.some((p) => !p.startsWith(`${s.user.id}/`))) return { erro: "Foto inválida.", valores: valoresDe(form) };

  const { data: post, error } = await s.supabase
    .from("posts")
    .insert({
      autor: s.user.id,
      espaco: d.espaco,
      tipo: d.tipo,
      texto: d.texto,
      caderno: d.caderno,
      ocorrido_em: d.ocorrido_em ?? null,
      local_texto: d.local_texto ?? null,
    })
    .select("id")
    .single<{ id: string }>();
  if (error || !post) return { erro: "Não consegui publicar. Tente de novo.", valores: valoresDe(form) };
  if (d.fotos.length) {
    const { error: e2 } = await s.supabase.from("post_images").insert(d.fotos.map((path, ordem) => ({ post_id: post.id, autor: s.user.id, path, ordem })));
    if (e2) return { erro: "O relato saiu, mas as fotos não. Tente anexar de novo.", valores: valoresDe(form) };
  }
  revalidatePath(d.espaco === "forum" ? "/forum" : "/alquimia");
  redirect(d.espaco === "forum" ? `/forum/p/${post.id}` : `/alquimia/${d.espaco === "alquimia_a" ? "a" : "b"}`);
}

export async function comentar(postId: string, texto: string): Promise<{ erro?: string }> {
  const s = await exigirMembro();
  const t = texto.trim();
  if (!t || t.length > 3000) return { erro: "O comentário precisa ter entre 1 e 3000 caracteres." };
  const { error } = await s.supabase.from("comments").insert({ post_id: postId, autor: s.user.id, texto: t });
  if (error) return { erro: "Não consegui comentar." };
  revalidatePath(`/forum/p/${postId}`);
  return {};
}

export async function ressoar(postId: string, ligar: boolean) {
  const s = await exigirMembro();
  if (ligar) await s.supabase.from("reactions").upsert({ post_id: postId, user_id: s.user.id }, { ignoreDuplicates: true });
  else await s.supabase.from("reactions").delete().eq("post_id", postId).eq("user_id", s.user.id);
}

export async function seguir(alvo: string, ligar: boolean) {
  const s = await exigirMembro();
  if (alvo === s.user.id) return;
  if (ligar) await s.supabase.from("follows").upsert({ seguidor: s.user.id, seguido: alvo }, { ignoreDuplicates: true });
  else await s.supabase.from("follows").delete().eq("seguidor", s.user.id).eq("seguido", alvo);
  revalidatePath(`/membro/${alvo}`);
}

export async function bloquear(alvo: string, ligar: boolean) {
  const s = await exigirMembro();
  if (alvo === s.user.id) return;
  if (ligar) {
    await s.supabase.from("blocks").upsert({ bloqueador: s.user.id, bloqueado: alvo }, { ignoreDuplicates: true });
    await s.supabase.from("follows").delete().eq("seguidor", s.user.id).eq("seguido", alvo);
  } else await s.supabase.from("blocks").delete().eq("bloqueador", s.user.id).eq("bloqueado", alvo);
  revalidatePath("/forum");
  revalidatePath(`/membro/${alvo}`);
}

export async function denunciar(alvoTipo: "post" | "comment" | "membro", alvoId: string, motivo: string): Promise<{ erro?: string }> {
  const s = await exigirMembro();
  const m = motivo.trim();
  if (!m) return { erro: "Conte em poucas palavras o que aconteceu." };
  const { error } = await s.supabase.from("reports").insert({ autor: s.user.id, alvo_tipo: alvoTipo, alvo_id: alvoId, motivo: m.slice(0, 1000) });
  return error ? { erro: "Não consegui enviar a denúncia." } : {};
}

export async function apagarPost(postId: string) {
  const s = await exigirMembro();
  const { data: imgs } = await s.supabase.from("post_images").select("path").eq("post_id", postId);
  await s.supabase.from("posts").delete().eq("id", postId);
  const paths = (imgs ?? []).map((i: { path: string }) => i.path).filter((p) => p.startsWith(`${s.user.id}/`));
  if (paths.length) await s.supabase.storage.from("fotos").remove(paths);
  revalidatePath("/forum");
  redirect("/forum");
}
