import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { seloValido } from "@/lib/midia/assinar";
import { ARQUIVOS, ehArquivo, ehId, pastaMidia } from "@/lib/midia/disco";
import { lerFaixa } from "@/lib/midia/faixa";

/** Entrega o vídeo, a capa ou o áudio. O endereço é assinado: só o recebe quem o banco deixou ver a publicação. */
export async function GET(req: Request, ctx: RouteContext<"/midia/[dono]/[id]/[arquivo]">) {
  const { dono, id, arquivo } = await ctx.params;
  const q = new URL(req.url).searchParams;
  if (!ehId(dono) || !ehId(id) || !ehArquivo(arquivo) || !seloValido(dono, id, arquivo, q.get("ate"), q.get("s"))) return new Response(null, { status: 403 });
  const caminho = path.join(pastaMidia(dono, id), arquivo);
  const info = await stat(caminho).catch(() => null);
  if (!info) return new Response(null, { status: 404 });
  const faixa = lerFaixa(req.headers.get("range"), info.size);
  if (faixa === "fora") return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${info.size}` } });
  const { de, ate } = faixa ?? { de: 0, ate: info.size - 1 };
  const corpo = Readable.toWeb(createReadStream(caminho, { start: de, end: Math.max(de, ate) })) as ReadableStream;
  return new Response(corpo, {
    status: faixa ? 206 : 200,
    headers: {
      "Content-Type": ARQUIVOS[arquivo],
      "Content-Length": String(ate - de + 1),
      "Accept-Ranges": "bytes",
      "Cache-Control": "private, max-age=10800",
      ...(faixa ? { "Content-Range": `bytes ${de}-${ate}/${info.size}` } : {}),
    },
  });
}
