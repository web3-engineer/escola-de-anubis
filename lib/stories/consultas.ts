import "server-only";
import { autoresDe } from "@/lib/forum/consultas";
import { assinarFotos, comAvatar } from "@/lib/forum/fotos";
import { CAMPOS_MIDIA, prontaParaTela, type LinhaMidia } from "@/lib/midia/consultas";
import type { exigirMembro } from "@/lib/sessao";
import type { Espectador, NaRoda, Story } from "./tipos";

type Sessao = Awaited<ReturnType<typeof exigirMembro>>;

/** Quem tem story agora: o meu na frente, depois o que ainda não vi. */
export async function rodaDeStories(s: Sessao, somenteFeed = false): Promise<NaRoda[]> {
  const { data } = await s.supabase.rpc(somenteFeed ? "roda_de_stories_feed" : "roda_de_stories");
  return comAvatar(s.supabase, (data ?? []) as NaRoda[]);
}

type Linha = { id: string; foto: string | null; legenda: string; criado_em: string; midias: LinhaMidia | null; story_vistos: { user_id: string; gostei: boolean }[] };

/** Os stories de uma pessoa, do mais antigo ao mais novo. O admin lê também os vencidos com denúncia: aqui só entram os de agora. */
export async function storiesDe(s: Sessao, autor: string): Promise<Story[]> {
  const { data } = await s.supabase.from("stories").select(`id, foto, legenda, criado_em, midias(${CAMPOS_MIDIA}), story_vistos(user_id, gostei)`).eq("autor", autor).gt("expira_em", new Date().toISOString()).order("criado_em");
  const linhas = (data ?? []) as unknown as Linha[];
  const fotos = await assinarFotos(s.supabase, linhas.flatMap((l) => (l.foto ? [l.foto] : [])));
  return linhas.flatMap((l): Story[] => {
    const minha = l.story_vistos.find((v) => v.user_id === s.user.id);
    const resto = { id: l.id, legenda: l.legenda, criado_em: l.criado_em, visto: !!minha || autor === s.user.id, gostei: minha?.gostei ?? false, vistas: l.story_vistos.length };
    if (l.midias) { const m = prontaParaTela(l.midias); return [{ ...resto, tipo: "video", url: m.url, capa: m.capa }]; }
    const url = l.foto && fotos.get(l.foto);
    return url ? [{ ...resto, tipo: "foto", url, capa: null }] : [];
  });
}

/** Quem viu um story meu, com quem gostou na frente (o banco só entrega a quem publicou). */
export async function espectadores(s: Sessao, story: string): Promise<Espectador[]> {
  const { data } = await s.supabase.from("story_vistos").select("user_id, gostei, stories!inner(autor)").eq("story_id", story).eq("stories.autor", s.user.id).order("gostei", { ascending: false }).order("visto_em", { ascending: false }).limit(500);
  const l = (data ?? []) as unknown as { user_id: string; gostei: boolean }[];
  const autor = await autoresDe(s, l.map((v) => v.user_id));
  return l.map((v) => ({ pessoa: autor(v.user_id), gostei: v.gostei }));
}
