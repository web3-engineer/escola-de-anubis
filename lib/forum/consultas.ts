import "server-only";
import { cache } from "react";
import type { exigirMembro } from "@/lib/sessao";
import { assinarFotos, comAvatar } from "./fotos";
import { prontaParaTela, type LinhaMidia } from "@/lib/midia/consultas";
import type { Interesse } from "./interesses";
import { contaNefertite } from "@/lib/nefertite/consultas";
import { LEVA, type Autor, type Comentario, type Espaco, type FiltroFeed, type Fonte, type Pessoa, type Peca, type PostVisto, type TipoPost } from "./tipos";

type Sessao = Awaited<ReturnType<typeof exigirMembro>>;
type Linha = {
  id: string;
  autor: string;
  espaco: Espaco;
  tipo: TipoPost;
  temas: Interesse[];
  texto: string;
  caderno: Record<string, string> | null;
  ocorrido_em: string | null;
  local_texto: string | null;
  criado_em: string;
  fontes: Fonte[];
  post_images: { path: string; ordem: number; proporcao: number | null; midias: LinhaMidia | null }[];
  reactions: { user_id: string }[];
  comments: { count: number }[];
};

const CAMPOS = "id, autor, espaco, tipo, temas, texto, caderno, ocorrido_em, local_texto, criado_em, fontes, post_images(path, ordem, proporcao, midias(id, dono, tipo, estado, duracao, largura, altura, onda)), reactions(user_id), comments(count)";

/** Nome e foto de cada pessoa (via RPC pública: ninguém lê o perfil dos outros direto). */
export async function autoresDe(s: Sessao, ids: string[]): Promise<(id: string) => Autor> {
  if (ids.length === 0) return (id) => ({ id, nome_exibicao: "Centelha", avatar_url: null });
  const { data } = await s.supabase.rpc("autores_publicos", { ids: [...new Set(ids)] });
  const porId = new Map((await comAvatar(s.supabase, (data ?? []) as Autor[])).map((a) => [a.id, a]));
  return (id) => porId.get(id) ?? { id, nome_exibicao: "Centelha", avatar_url: null };
}

/** Junta autores, fotos com URL assinada e contagens. O RLS já filtrou o que a pessoa pode ver. */
async function montar(s: Sessao, linhas: Linha[]): Promise<PostVisto[]> {
  if (linhas.length === 0) return [];
  const [autor, url, nefertite, { data: bios }] = await Promise.all([
    autoresDe(s, linhas.map((l) => l.autor)),
    assinarFotos(s.supabase, linhas.flatMap((l) => l.post_images.filter((i) => !i.midias).map((i) => i.path))),
    contaNefertite(s),
    s.supabase.rpc("bios_dos_autores", { ids: [...new Set(linhas.map((l) => l.autor))] }),
  ]);
  const bioPorId = new Map(((bios ?? []) as { id: string; bio: string | null }[]).map((p) => [p.id, p.bio]));
  const pecaDe = (i: Linha["post_images"][number]): Peca[] => {
    if (i.midias?.tipo === "audio") return [];
    if (i.midias) { const m = prontaParaTela(i.midias); return [{ tipo: "video", url: m.url, capa: m.capa, proporcao: i.proporcao, duracao: m.duracao }]; }
    const u = url.get(i.path);
    return u ? [{ tipo: "foto", url: u, proporcao: i.proporcao }] : [];
  };
  return linhas.map((l) => ({
    id: l.id,
    autor: { ...autor(l.autor), bio: bioPorId.get(l.autor) ?? null },
    espaco: l.espaco,
    tipo: l.tipo,
    temas: l.temas ?? [],
    texto: l.texto,
    caderno: l.caderno,
    ocorrido_em: l.ocorrido_em,
    local_texto: l.local_texto,
    criado_em: l.criado_em,
    pecas: [...l.post_images].sort((a, b) => a.ordem - b.ordem).flatMap(pecaDe),
    audio: l.post_images.flatMap((i) => (i.midias?.tipo === "audio" ? [prontaParaTela(i.midias)] : []))[0] ?? null,
    fontes: l.fontes ?? [],
    ressoa: l.reactions.length,
    euRessoei: l.reactions.some((r) => r.user_id === s.user.id),
    comentarios: l.comments[0]?.count ?? 0,
    // O que Nefertite publicou é de todo ADM: qualquer um deles apaga.
    meu: l.autor === s.user.id || l.autor === nefertite?.id,
  }));
}

/** A conta Anúbis, a voz do feed principal. Null enquanto ela não existe. */
export async function contaAnubis(s: Sessao): Promise<string | null> {
  const { data } = await s.supabase.rpc("conta_anubis");
  return (data as string | null) ?? null;
}

/** Quem fala no feed principal: os ADMs, Anúbis, A Testemunha e Nefertite. */
export const vozesDoFeed = cache(async (s: Sessao): Promise<string[]> => {
  const { data } = await s.supabase.rpc("vozes_do_feed");
  return (data as string[] | null) ?? [];
});

/** Uma leva do feed, da mais nova à mais antiga; `antes` é a data da última que a pessoa já tem na tela. */
export async function carregarFeed(s: Sessao, opts: FiltroFeed & { antes?: string }): Promise<PostVisto[]> {
  let q = s.supabase.from("posts").select(CAMPOS).eq("espaco", opts.espaco).order("criado_em", { ascending: false }).limit(LEVA);
  if (opts.autor) q = q.eq("autor", opts.autor);
  if (opts.tema) q = q.contains("temas", [opts.tema]);
  if (opts.antes) q = q.lt("criado_em", opts.antes);
  if (opts.aba === "casa") {
    const vozes = await vozesDoFeed(s);
    if (vozes.length === 0) return [];
    q = q.in("autor", vozes);
  }
  if (opts.aba === "seguindo") {
    const { data: segue } = await s.supabase.from("follows").select("seguido").eq("seguidor", s.user.id);
    const ids = (segue ?? []).map((f: { seguido: string }) => f.seguido);
    if (ids.length === 0) return [];
    // As da própria pessoa entram também: ela se vê no meio de quem segue.
    q = q.in("autor", [...ids, s.user.id]);
  }
  const { data } = await q;
  return montar(s, (data ?? []) as unknown as Linha[]);
}

export async function comentariosDe(s: Sessao, postId: string): Promise<Comentario[]> {
  const { data } = await s.supabase.from("comments").select("id, autor, texto, criado_em").eq("post_id", postId).order("criado_em").limit(500);
  const lista = (data ?? []) as { id: string; autor: string; texto: string; criado_em: string }[];
  const autor = await autoresDe(s, lista.map((c) => c.autor));
  return lista.map((c) => ({ ...c, autor: autor(c.autor), meu: c.autor === s.user.id }));
}

export async function carregarPost(s: Sessao, id: string) {
  const { data } = await s.supabase.from("posts").select(CAMPOS).eq("id", id).maybeSingle();
  if (!data) return null;
  const [[post], comentarios] = await Promise.all([montar(s, [data as unknown as Linha]), comentariosDe(s, id)]);
  return { post: post!, comentarios };
}

/** Pessoas que já se apresentaram: sem termo, sugestões por interesse em comum; com termo, busca pelo nome. */
export async function pessoasDaTribo(s: Sessao, termo?: string, limite = 12): Promise<Pessoa[]> {
  const { data } = await s.supabase.rpc("membros_da_tribo", { p_termo: termo ?? null, p_limite: limite });
  return comAvatar(s.supabase, (data ?? []) as Pessoa[]);
}

/** O avatar de quem está usando o app, pronto para a tela. */
export async function meuAutor(s: Sessao): Promise<Autor> {
  const [eu] = await comAvatar(s.supabase, [{ id: s.user.id, nome_exibicao: s.perfil.nome_exibicao, avatar_url: s.perfil.avatar_url }]);
  return eu!;
}
