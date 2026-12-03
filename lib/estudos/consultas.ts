import "server-only";
import type { criarClienteServidor } from "@/lib/supabase/servidor";
import { CANAL_ID, lerFeed, type Video } from "./youtube";

type Sb = Awaited<ReturnType<typeof criarClienteServidor>>;
export type Modulo = { id: string; titulo: string; descricao: string; conteudo: string; tipo: "curso" | "leitura" | "video" | "transmissao"; youtube_id: string | null; ordem: number; publicado: boolean };

/** O feed público é atualizado no máximo a cada cinco minutos; falhas não derrubam o fórum. */
export async function videosCanal(): Promise<Video[]> {
  try {
    const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${CANAL_ID}`, { next: { revalidate: 300 }, signal: AbortSignal.timeout(6000) });
    if (!res.ok) throw new Error(`YouTube ${res.status}`);
    return lerFeed(await res.text());
  } catch { return []; }
}
export async function modulos(sb: Sb, admin = false): Promise<Modulo[]> {
  let q = sb.from("estudo_modulos").select("id,titulo,descricao,conteudo,tipo,youtube_id,ordem,publicado").order("ordem").order("criado_em", { ascending: false });
  if (!admin) q = q.eq("publicado", true);
  const { data } = await q;
  return (data ?? []) as Modulo[];
}
export async function videosNaoLidos(sb: Sb): Promise<Video[]> {
  const [videos, { data, error }] = await Promise.all([videosCanal(), sb.from("youtube_videos_lidos").select("video_id")]);
  if (error) return [];
  const lidos = new Set((data ?? []).map((v: {video_id: string}) => v.video_id));
  return videos.filter((v) => !lidos.has(v.id));
}
