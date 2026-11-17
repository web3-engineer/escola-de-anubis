import "server-only";
import type { exigirMembro } from "@/lib/sessao";
import type { Autor, Espaco, PostVisto, TipoPost } from "./tipos";

type Sessao = Awaited<ReturnType<typeof exigirMembro>>;
type Linha = {
  id: string;
  autor: string;
  espaco: Espaco;
  tipo: TipoPost;
  texto: string;
  caderno: Record<string, string> | null;
  ocorrido_em: string | null;
  local_texto: string | null;
  criado_em: string;
  post_images: { path: string; ordem: number }[];
  reactions: { user_id: string }[];
  comments: { count: number }[];
};

const CAMPOS = "id, autor, espaco, tipo, texto, caderno, ocorrido_em, local_texto, criado_em, post_images(path, ordem), reactions(user_id), comments(count)";

/** Junta autores (via RPC pública), fotos com URL assinada e contagens. O RLS já filtrou o que a pessoa pode ver. */
async function montar(s: Sessao, linhas: Linha[]): Promise<PostVisto[]> {
  if (linhas.length === 0) return [];
  const ids = [...new Set(linhas.map((l) => l.autor))];
  const paths = linhas.flatMap((l) => l.post_images.map((i) => i.path));
  const [{ data: autores }, assinadas] = await Promise.all([
    s.supabase.rpc("autores_publicos", { ids }),
    paths.length ? s.supabase.storage.from("fotos").createSignedUrls(paths, 3600) : Promise.resolve({ data: [] as { path: string | null; signedUrl: string }[] }),
  ]);
  const porId = new Map(((autores ?? []) as Autor[]).map((a) => [a.id, a]));
  const url = new Map((assinadas.data ?? []).map((a) => [a.path, a.signedUrl]));
  return linhas.map((l) => ({
    id: l.id,
    autor: porId.get(l.autor) ?? { id: l.autor, nome_exibicao: "Centelha", avatar_url: null },
    espaco: l.espaco,
    tipo: l.tipo,
    texto: l.texto,
    caderno: l.caderno,
    ocorrido_em: l.ocorrido_em,
    local_texto: l.local_texto,
    criado_em: l.criado_em,
    fotos: [...l.post_images].sort((a, b) => a.ordem - b.ordem).map((i) => url.get(i.path)).filter((u): u is string => !!u),
    ressoa: l.reactions.length,
    euRessoei: l.reactions.some((r) => r.user_id === s.user.id),
    comentarios: l.comments[0]?.count ?? 0,
    meu: l.autor === s.user.id,
  }));
}

export async function carregarFeed(s: Sessao, opts: { espaco: Espaco; aba?: "todos" | "seguindo"; autor?: string; limite?: number }) {
  let q = s.supabase.from("posts").select(CAMPOS).eq("espaco", opts.espaco).order("criado_em", { ascending: false }).limit(opts.limite ?? 40);
  if (opts.autor) q = q.eq("autor", opts.autor);
  if (opts.aba === "seguindo") {
    const { data: segue } = await s.supabase.from("follows").select("seguido").eq("seguidor", s.user.id);
    const ids = (segue ?? []).map((f: { seguido: string }) => f.seguido);
    if (ids.length === 0) return [];
    q = q.in("autor", ids);
  }
  const { data } = await q;
  return montar(s, (data ?? []) as unknown as Linha[]);
}

export async function carregarPost(s: Sessao, id: string) {
  const { data } = await s.supabase.from("posts").select(CAMPOS).eq("id", id).maybeSingle();
  if (!data) return null;
  const [post] = await montar(s, [data as unknown as Linha]);
  const { data: coms } = await s.supabase.from("comments").select("id, autor, texto, criado_em").eq("post_id", id).order("criado_em");
  const lista = (coms ?? []) as { id: string; autor: string; texto: string; criado_em: string }[];
  const { data: autores } = lista.length ? await s.supabase.rpc("autores_publicos", { ids: [...new Set(lista.map((c) => c.autor))] }) : { data: [] };
  const porId = new Map(((autores ?? []) as Autor[]).map((a) => [a.id, a]));
  return {
    post: post!,
    comentarios: lista.map((c) => ({ ...c, autor: porId.get(c.autor) ?? { id: c.autor, nome_exibicao: "Centelha", avatar_url: null }, meu: c.autor === s.user.id })),
  };
}
