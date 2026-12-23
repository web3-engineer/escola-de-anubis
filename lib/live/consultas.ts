import "server-only";
import { autoresDe, meuAutor } from "@/lib/forum/consultas";
import type { exigirMembro } from "@/lib/sessao";
import type { Autor } from "@/lib/forum/tipos";
import { liveLigada } from "./servidor";
import type { ComentarioLive, ConversaLive, EstadoLive, LiveVista } from "./tipos";

type Sessao = Awaited<ReturnType<typeof exigirMembro>>;
type Linha = { id: string; dono: string; titulo: string; estado: EstadoLive; comentarios_abertos: boolean; gravar: boolean; comecou_em: string | null; midia_id: string | null };
const CAMPOS = "id, dono, titulo, estado, comentarios_abertos, gravar, comecou_em, midia_id";

/** Quem está ao vivo agora, com quem eu sigo na frente. */
export async function livesNoAr(s: Sessao): Promise<{ id: string; titulo: string; dono: Autor }[]> {
  if (!liveLigada()) return [];
  const [{ data }, { data: sigo }] = await Promise.all([
    s.supabase.from("lives").select("id, dono, titulo").eq("estado", "ao_vivo").order("comecou_em", { ascending: false }).limit(30),
    s.supabase.from("follows").select("seguido").eq("seguidor", s.user.id),
  ]);
  const lista = (data ?? []) as { id: string; dono: string; titulo: string }[];
  const autor = await autoresDe(s, lista.map((l) => l.dono));
  const meus = new Set((sigo ?? []).map((f: { seguido: string }) => f.seguido));
  return lista.map((l) => ({ id: l.id, titulo: l.titulo, dono: autor(l.dono) })).sort((a, b) => Number(meus.has(b.dono.id)) - Number(meus.has(a.dono.id)));
}

/** A live, se o banco deixar a pessoa ver. `mural`: a publicação com a gravação, quando já saiu. */
export async function lerLive(s: Sessao, id: string): Promise<{ live: LiveVista; mural: string | null } | null> {
  const { data } = await s.supabase.from("lives").select(CAMPOS).eq("id", id).maybeSingle<Linha>();
  if (!data) return null;
  const dono = data.dono === s.user.id ? await meuAutor(s) : (await autoresDe(s, [data.dono]))(data.dono);
  const { data: post } = data.midia_id ? await s.supabase.from("post_images").select("post_id").eq("midia_id", data.midia_id).maybeSingle<{ post_id: string }>() : { data: null };
  const { midia_id: _, ...resto } = data;
  void _;
  return { live: { ...resto, dono }, mural: post?.post_id ?? null };
}

export async function lerConversaLive(s: Sessao, id: string): Promise<ConversaLive> {
  const [{ data }, { data: l }] = await Promise.all([
    s.supabase.from("live_comentarios").select("id, autor, texto, criado_em").eq("live_id", id).order("criado_em", { ascending: false }).limit(60),
    s.supabase.from("lives").select("fixado, comentarios_abertos").eq("id", id).maybeSingle<{ fixado: string | null; comentarios_abertos: boolean }>(),
  ]);
  type C = { id: string; autor: string; texto: string; criado_em: string };
  const linhas = ((data ?? []) as C[]).reverse();
  const { data: preso } = l?.fixado ? await s.supabase.from("live_comentarios").select("id, autor, texto, criado_em").eq("id", l.fixado).maybeSingle<C>() : { data: null };
  const autor = await autoresDe(s, [...linhas, ...(preso ? [preso] : [])].map((c) => c.autor));
  const ver = (c: C): ComentarioLive => ({ ...c, autor: autor(c.autor) });
  return { comentarios: linhas.map(ver), fixado: preso ? ver(preso) : null, aberta: l?.comentarios_abertos ?? true };
}

/** Quem a pessoa bloqueou: os comentários deles não aparecem para ela, nem os que chegam ao vivo. */
export async function bloqueadosPor(s: Sessao): Promise<string[]> {
  const { data } = await s.supabase.from("blocks").select("bloqueado").eq("bloqueador", s.user.id);
  return (data ?? []).map((b: { bloqueado: string }) => b.bloqueado);
}
