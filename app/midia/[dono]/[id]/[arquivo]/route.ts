import path from "node:path";
import { seloValido } from "@/lib/midia/assinar";
import { ARQUIVOS, ehArquivo, ehId, pastaMidia } from "@/lib/midia/disco";
import { servirArquivo } from "@/lib/midia/servir";

/** Entrega o vídeo, a capa ou o áudio. O endereço é assinado: só o recebe quem o banco deixou ver a publicação. */
export async function GET(req: Request, ctx: RouteContext<"/midia/[dono]/[id]/[arquivo]">) {
  const { dono, id, arquivo } = await ctx.params;
  const q = new URL(req.url).searchParams;
  if (!ehId(dono) || !ehId(id) || !ehArquivo(arquivo) || !seloValido(dono, id, arquivo, q.get("ate"), q.get("s"))) return new Response(null, { status: 403 });
  return servirArquivo(req, path.join(pastaMidia(dono, id), arquivo), ARQUIVOS[arquivo], "private, max-age=10800");
}
