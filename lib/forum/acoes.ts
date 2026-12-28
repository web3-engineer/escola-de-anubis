"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { after } from "next/server";
import { enviarAvisosPendentes } from "@/lib/avisos/pendentes";
import { exigirMembro } from "@/lib/sessao";
import { carregarFeed, comentariosDe, meuAutor, pessoasDaTribo } from "./consultas";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { contaNefertite } from "@/lib/nefertite/consultas";
import { publicarComoNefertite } from "@/lib/nefertite/publicar";
import { ehNomeDaCasa, falaNoFeed, NOME_RESERVADO, podePublicar } from "./casa";
import { lerLinks } from "./links";
import { limparInteresses, MAX_BIO } from "./interesses";
import { ehTema, lerTemas } from "./temas";
import { apagarMidia } from "@/lib/midia/disco";
import { MAX_PECAS, TIPOS_POST, type Comentario, type FiltroFeed, type Pessoa, type PostVisto } from "./tipos";

export type EstadoPost = { erro?: string; valores?: Record<string, string> };

const valoresDe = (f: FormData) => Object.fromEntries([...f.entries()].filter((e): e is [string, string] => typeof e[1] === "string"));

const Post = z.object({
  espaco: z.enum(["forum", "alquimia_a", "alquimia_b"]),
  tipo: z.enum(Object.keys(TIPOS_POST) as [keyof typeof TIPOS_POST, ...(keyof typeof TIPOS_POST)[]]),
  texto: z.string().trim().max(8000, "O texto passou de 8000 caracteres."),
  ocorrido_em: z.iso.datetime({ offset: true, message: "Data do acontecido inválida." }).optional(),
  local_texto: z.string().trim().max(120).optional(),
  anexos: z.array(z.union([z.object({ foto: z.string(), proporcao: z.number().min(0.2).max(5).nullable().catch(null) }), z.object({ midia: z.uuid() })])).max(MAX_PECAS + 1, "Cabem 4 fotos ou vídeos e um áudio."),
  caderno: z.record(z.string(), z.string().max(4000)).nullable(),
  temas: z.array(z.string()).refine((t) => lerTemas(t) !== null, "Escolha até três temas válidos."),
}).refine((p) => p.texto || p.anexos.length > 0, "Escolha uma foto, um vídeo, um áudio ou escreva alguma coisa.");

const lerJson = (t: string): unknown => { try { return JSON.parse(t); } catch { return null; } };

const CAMPOS_CADERNO = ["contexto", "intencao", "setSetting", "sentiu", "deuErrado", "integrou", "referencias"] as const;

export async function criarPost(_: EstadoPost, form: FormData): Promise<EstadoPost> {
  const s = await exigirMembro();
  const espaco = String(form.get("espaco") ?? "forum");
  if (espaco === "forum" && !podePublicar(s.perfil)) return { erro: "Só os ADMs da Escola publicam no feed.", valores: valoresDe(form) };
  const comoNefertite = form.get("como") === "nefertite";
  if (comoNefertite && (espaco !== "forum" || s.perfil.papel !== "admin")) return { erro: "Só os ADMs publicam como Nefertite.", valores: valoresDe(form) };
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
    anexos: lerJson(String(form.get("anexos") || "[]")),
    caderno,
    temas: lerJson(String(form.get("temas") || "[]")),
  });
  if (!r.success) return { erro: r.error.issues[0]?.message ?? "Confira a publicação.", valores: valoresDe(form) };
  const d = r.data;
  if (d.tipo === "caderno" && d.espaco === "forum") return { erro: "Caderno de pesquisa é só da Alquimia.", valores: valoresDe(form) };
  if (d.tipo === "pergunta" && !s.perfil.voz && !comoNefertite) return { erro: "Só Anúbis e Nefertite fazem perguntas à tribo.", valores: valoresDe(form) };
  if (d.tipo === "mundo") return { erro: "O mundo hoje sai do painel, com as fontes.", valores: valoresDe(form) };
  if (d.anexos.some((a) => "foto" in a && !a.foto.startsWith(`${s.user.id}/`))) return { erro: "Foto inválida.", valores: valoresDe(form) };

  if (comoNefertite) {
    const r = await publicarComoNefertite(s.user.id, d);
    if ("erro" in r) return { erro: r.erro, valores: valoresDe(form) };
    revalidatePath("/", "layout");
    redirect("/forum");
  }

  const { data: post, error } = await s.supabase
    .from("posts")
    .insert({
      autor: s.user.id,
      espaco: d.espaco,
      tipo: d.tipo,
      temas: d.temas,
      texto: d.texto,
      caderno: d.caderno,
      ocorrido_em: d.ocorrido_em ?? null,
      local_texto: d.local_texto ?? null,
    })
    .select("id")
    .single<{ id: string }>();
  if (error || !post) return { erro: "Não consegui publicar. Tente de novo.", valores: valoresDe(form) };
  if (d.anexos.length) {
    // O banco confere de quem é cada mídia e escreve o caminho e a proporção dela.
    const linhas = d.anexos.map((a, ordem) => ({ post_id: post.id, autor: s.user.id, ordem, ...("foto" in a ? { path: a.foto, proporcao: a.proporcao, midia_id: null } : { path: `${s.user.id}/midia-${a.midia}`, proporcao: null, midia_id: a.midia }) }));
    const { error: e2 } = await s.supabase.from("post_images").insert(linhas);
    if (e2) {
      // Sem os anexos, não é a publicação que a pessoa quis: desfaz, para ela tentar de novo sem sobrar uma pela metade.
      await s.supabase.from("posts").delete().eq("id", post.id);
      return { erro: "Um dos anexos não foi aceito. Tire e ponha de novo.", valores: valoresDe(form) };
    }
  }
  if (d.espaco !== "forum") {
    revalidatePath("/alquimia");
    redirect(`/alquimia/${d.espaco === "alquimia_a" ? "a" : "b"}`);
  }
  if (s.perfil.voz) after(() => avisarDoAnubis(post.id));
  revalidatePath("/", "layout");
  redirect(espaco !== "forum" || falaNoFeed(s.perfil) ? "/forum" : `/membro/${s.user.id}`);
}

/** Avisa a tribo do que Anúbis publicou (o banco deixa passar um aviso por dia) e chama os aparelhos. */
async function avisarDoAnubis(postId: string) {
  const { data, error } = await criarClienteAdmin().rpc("avisar_do_anubis", { p_post: postId });
  if (error) return console.error("Aviso de Anúbis:", error.message);
  if (data) await enviarAvisosPendentes(new Date()).catch((e) => console.error("Aviso de Anúbis:", e instanceof Error ? e.message : "falha no envio"));
}

const Id = z.uuid();

/** Avisos de rede chegam ao aparelho logo; o que falhar sai na próxima rodada do agendador. */
const chamarAgora = (quem: string) => after(() => enviarAvisosPendentes(new Date(), [quem]).catch((e) => console.error("Aviso da tribo:", e instanceof Error ? e.message : "falha no envio")));

export async function comentar(postId: string, texto: string): Promise<{ erro?: string; comentario?: Comentario }> {
  const s = await exigirMembro();
  const t = texto.trim();
  if (!Id.safeParse(postId).success || !t || t.length > 3000) return { erro: "O comentário precisa ter entre 1 e 3000 caracteres." };
  const { data, error } = await s.supabase.from("comments").insert({ post_id: postId, autor: s.user.id, texto: t }).select("id, texto, criado_em").single<{ id: string; texto: string; criado_em: string }>();
  if (error || !data) return { erro: "Não consegui comentar. Tente de novo." };
  const { data: post } = await s.supabase.from("posts").select("autor").eq("id", postId).maybeSingle<{ autor: string }>();
  if (post && post.autor !== s.user.id) chamarAgora(post.autor);
  return { comentario: { ...data, autor: await meuAutor(s), meu: true } };
}

export async function lerComentarios(postId: string): Promise<Comentario[]> {
  const s = await exigirMembro();
  return Id.safeParse(postId).success ? comentariosDe(s, postId) : [];
}

/** Quem comentou apaga o seu; quem publicou apaga qualquer um da própria publicação (o banco confere). */
export async function apagarComentario(id: string): Promise<{ erro?: string }> {
  const s = await exigirMembro();
  const { data, error } = await s.supabase.from("comments").delete().eq("id", id).select("id");
  return error || !data?.length ? { erro: "Não consegui apagar. Tente de novo." } : {};
}

export async function ressoar(postId: string, ligar: boolean): Promise<{ ok: boolean }> {
  const s = await exigirMembro();
  const { error } = ligar
    ? await s.supabase.from("reactions").upsert({ post_id: postId, user_id: s.user.id }, { ignoreDuplicates: true })
    : await s.supabase.from("reactions").delete().eq("post_id", postId).eq("user_id", s.user.id);
  return { ok: !error };
}

const Filtro = z.object({ espaco: z.enum(["forum", "alquimia_a", "alquimia_b"]), aba: z.enum(["seguindo", "casa"]).optional(), autor: z.uuid().optional(), tema: z.custom<import("./interesses").Interesse>(ehTema).optional() });

/** Quem publicou pode organizar o conteúdo antigo por tema. */
export async function alterarTemas(postId: string, temas: unknown): Promise<{ erro?: string }> {
  const s = await exigirMembro();
  const lista = lerTemas(temas);
  if (!Id.safeParse(postId).success || !lista || s.perfil.suspenso) return { erro: "Confira os temas escolhidos." };
  const { data: post } = await s.supabase.from("posts").select("autor").eq("id", postId).maybeSingle<{ autor: string }>();
  const nefertite = s.perfil.papel === "admin" ? await contaNefertite(s) : null;
  if (!post || (post.autor !== s.user.id && post.autor !== nefertite?.id)) return { erro: "Você não pode editar esta publicação." };
  const { error } = await s.supabase.from("posts").update({ temas: lista }).eq("id", postId);
  if (error) return { erro: "Não consegui salvar os temas. Tente novamente." };
  revalidatePath("/forum");
  revalidatePath(`/forum/p/${postId}`);
  return {};
}

/** A próxima leva do feed, para quem rola até o fim. */
export async function maisPosts(filtro: FiltroFeed, antes: string): Promise<PostVisto[]> {
  const s = await exigirMembro();
  const f = Filtro.safeParse(filtro);
  if (!f.success || !z.iso.datetime({ offset: true }).safeParse(antes).success) return [];
  return carregarFeed(s, { ...f.data, antes });
}

export async function buscarPessoas(termo: string): Promise<Pessoa[]> {
  const s = await exigirMembro();
  const t = String(termo).trim().slice(0, 60);
  return t.length < 2 ? [] : pessoasDaTribo(s, t, 20);
}

export type EstadoPerfil = { erro?: string; ok?: boolean };
const PerfilTribo = z.object({
  nome: z.string().trim().min(1, "Escreva o nome que os outros vão ver.").max(60, "O nome pode ter até 60 letras."),
  bio: z.string().trim().max(MAX_BIO, `A bio pode ter até ${MAX_BIO} letras.`),
});

/** Nome, bio, interesses e foto do perfil. `avatar`: "" mantém, "remover" tira, ou o caminho da foto que acabou de subir. */
export async function salvarPerfil(_: EstadoPerfil, form: FormData): Promise<EstadoPerfil> {
  const s = await exigirMembro();
  const v = PerfilTribo.safeParse({ nome: form.get("nome"), bio: form.get("bio") ?? "" });
  if (!v.success) return { erro: v.error.issues[0]!.message };
  if (ehNomeDaCasa(v.data.nome) && !s.perfil.voz && !s.perfil.testemunha) return { erro: NOME_RESERVADO };
  const links = lerLinks(lerJson(String(form.get("links") || "[]")));
  if ("erro" in links) return links;
  const avatar = String(form.get("avatar") ?? "");
  const minha = `${s.user.id}/avatar-`;
  if (avatar && avatar !== "remover" && !avatar.startsWith(minha)) return { erro: "Foto inválida." };
  const troca = avatar === "" ? {} : { avatar_url: avatar === "remover" ? null : `fotos/${avatar}` };
  const { error } = await s.supabase
    .from("profiles")
    .update({ nome_exibicao: v.data.nome, bio: v.data.bio || null, interesses: limparInteresses(form.getAll("interesses").map(String)), links: links.links, ...troca })
    .eq("id", s.user.id);
  if (error) return { erro: "Não consegui salvar agora. Tente de novo." };
  const antiga = s.perfil.avatar_url;
  if (avatar && antiga?.startsWith(`fotos/${minha}`)) await s.supabase.storage.from("fotos").remove([antiga.slice("fotos/".length)]);
  revalidatePath("/", "layout");
  redirect(`/membro/${s.user.id}`);
}

export async function seguir(alvo: string, ligar: boolean) {
  const s = await exigirMembro();
  if (alvo === s.user.id) return;
  if (ligar) await s.supabase.from("follows").upsert({ seguidor: s.user.id, seguido: alvo }, { ignoreDuplicates: true });
  else await s.supabase.from("follows").delete().eq("seguidor", s.user.id).eq("seguido", alvo);
  if (ligar) chamarAgora(alvo);
  revalidatePath("/forum");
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

export async function denunciar(alvoTipo: "post" | "comment" | "membro" | "mensagem" | "live" | "live_comentario" | "story", alvoId: string, motivo: string): Promise<{ erro?: string }> {
  const s = await exigirMembro();
  const m = motivo.trim();
  if (!m) return { erro: "Conte em poucas palavras o que aconteceu." };
  const { error } = await s.supabase.from("reports").insert({ autor: s.user.id, alvo_tipo: alvoTipo, alvo_id: alvoId, motivo: m.slice(0, 1000) });
  return error ? { erro: "Não consegui enviar a denúncia." } : {};
}

export async function apagarPost(postId: string): Promise<{ erro?: string }> {
  const s = await exigirMembro();
  const { data: imgs } = await s.supabase.from("post_images").select("path, midia_id").eq("post_id", postId);
  const { data, error } = await s.supabase.from("posts").delete().eq("id", postId).select("id");
  if (error || !data?.length) return { erro: "Não consegui apagar. Tente de novo." };
  // As minhas e, para o ADM, as de Nefertite (a pasta dela só o servidor alcança).
  const nefertite = (await contaNefertite(s))?.id;
  for (const dono of nefertite ? [s.user.id, nefertite] : [s.user.id]) {
    const suas = ((imgs ?? []) as { path: string; midia_id: string | null }[]).filter((i) => i.path.startsWith(`${dono}/`));
    const paths = suas.filter((i) => !i.midia_id).map((i) => i.path);
    if (paths.length) await (dono === nefertite ? criarClienteAdmin() : s.supabase).storage.from("fotos").remove(paths);
    await Promise.all(suas.map((i) => i.midia_id && apagarMidia(dono, i.midia_id)));
  }
  revalidatePath("/", "layout");
  return {};
}
