import "server-only";
import type { criarClienteServidor } from "@/lib/supabase/servidor";
import { listarObras, listarVerbetes } from "@/lib/biblioteca/carregar";
import { livrosDaEscola } from "@/lib/livros/obra";
import { corDoLivro, obraDoLivro } from "@/lib/livros/tipos";
import { montarEstudos, type Acervo, type Etapa, type EstudoDaPessoa } from "./etapas";
import { CANAL_ID, lerFeed, type Video } from "./youtube";

type Sb = Awaited<ReturnType<typeof criarClienteServidor>>;
export type Modulo = { id: string; titulo: string; descricao: string; conteudo: string; tipo: "curso" | "leitura" | "video" | "transmissao"; youtube_id: string | null; ordem: number; publicado: boolean; etapas: Etapa[]; avisado_em: string | null; avisados: number };

/** O feed público é atualizado no máximo a cada cinco minutos; falhas não derrubam o fórum. */
export async function videosCanal(): Promise<Video[]> {
  try {
    const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${CANAL_ID}`, { next: { revalidate: 300 }, signal: AbortSignal.timeout(2500) });
    if (!res.ok) throw new Error(`YouTube ${res.status}`);
    return lerFeed(await res.text());
  } catch { return []; }
}
export async function modulos(sb: Sb, admin = false): Promise<Modulo[]> {
  let q = sb.from("estudo_modulos").select("id,titulo,descricao,conteudo,tipo,youtube_id,ordem,publicado,etapas,avisado_em,avisados").order("ordem").order("criado_em", { ascending: false });
  if (!admin) q = q.eq("publicado", true);
  const { data } = await q;
  return (data ?? []) as Modulo[];
}
/** O que uma etapa pode pedir para ler: só o que já está na Biblioteca de todos. */
export const acervo = async (sb: Sb): Promise<Acervo> => ({
  obras: [
    ...listarObras().map((o) => ({ slug: o.obra, titulo: o.titulo, autor: o.autor, capa: o.capa, cor: o.capaCor, capaTitulo: o.capaTitulo })),
    ...(await livrosDaEscola(sb)).map((l) => ({ slug: obraDoLivro(l.id), titulo: l.titulo, autor: l.autor, cor: corDoLivro(l.id) })),
  ],
  verbetes: listarVerbetes().map((v) => ({ slug: v.slug, titulo: v.titulo })),
});

/** Todos os estudos publicados, com o que a pessoa já cumpriu em cada um. */
export async function estudosDaPessoa(sb: Sb): Promise<EstudoDaPessoa<Modulo>[]> {
  const [lista, { data }] = await Promise.all([modulos(sb), sb.from("estudo_etapas_feitas").select("estudo_id, etapa")]);
  return montarEstudos(lista, (data ?? []) as { estudo_id: string; etapa: string }[]);
}
/** Os que viram tarefa no Caminho. Transmissão ao vivo sem etapas é evento, não tarefa: fica só no Fórum. */
export const doCaminho = (lista: EstudoDaPessoa<Modulo>[]) => lista.filter(({ estudo }) => estudo.tipo !== "transmissao" || estudo.etapas.length > 0);
/** Ids dos estudos cujo aviso a pessoa ainda não viu. */
export async function estudosNovos(sb: Sb): Promise<Set<string>> {
  const { data } = await sb.from("notificacoes").select("href").eq("tipo", "estudo").is("lida_em", null);
  return new Set(((data ?? []) as { href: string | null }[]).map((n) => n.href?.split("/").pop() ?? ""));
}
export async function videosNaoLidos(sb: Sb): Promise<Video[]> {
  const [videos, { data, error }] = await Promise.all([videosCanal(), sb.from("youtube_videos_lidos").select("video_id")]);
  if (error) return [];
  const lidos = new Set((data ?? []).map((v: {video_id: string}) => v.video_id));
  return videos.filter((v) => !lidos.has(v.id));
}
