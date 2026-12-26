import { z } from "zod";
import { membroDaApi, NEGADO } from "@/lib/midia/sessao";

export async function GET(_: Request, ctx: RouteContext<"/api/escola/arquivo/[id]">) {
  const s = await membroDaApi();
  if (!s) return NEGADO();
  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) return new Response(null, { status: 404 });
  const { data: post, error } = await s.supabase.from("salas_aula_posts").select("arquivo_caminho, arquivo_nome").eq("id", id).eq("tipo", "arquivo").maybeSingle<{ arquivo_caminho: string | null; arquivo_nome: string | null }>();
  if (error) return Response.json({ erro: "Não foi possível abrir o arquivo." }, { status: 503 });
  if (!post?.arquivo_caminho || !post.arquivo_nome) return new Response(null, { status: 404 });
  const { data, error: erro } = await s.supabase.storage.from("sala-aula").download(post.arquivo_caminho);
  if (erro || !data) return Response.json({ erro: "Não foi possível abrir o arquivo." }, { status: 503 });
  const nome = encodeURIComponent(post.arquivo_nome.toWellFormed()).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  return new Response(data, { headers: { "Content-Type": "application/octet-stream", "Content-Disposition": `attachment; filename="arquivo"; filename*=UTF-8''${nome}`, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; sandbox" } });
}
