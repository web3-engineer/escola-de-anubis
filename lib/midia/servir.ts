import "server-only";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import { lerFaixa } from "./faixa";

/** Entrega um arquivo do disco, inteiro ou no pedaço pedido: sem o Range o iPhone não toca nem vídeo nem áudio. */
export async function servirArquivo(req: Request, caminho: string, tipo: string, cache: string): Promise<Response> {
  const info = await stat(caminho).catch(() => null);
  if (!info) return new Response(null, { status: 404 });
  const faixa = lerFaixa(req.headers.get("range"), info.size);
  if (faixa === "fora") return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${info.size}` } });
  const { de, ate } = faixa ?? { de: 0, ate: info.size - 1 };
  const corpo = Readable.toWeb(createReadStream(caminho, { start: de, end: Math.max(de, ate) })) as ReadableStream;
  return new Response(corpo, {
    status: faixa ? 206 : 200,
    headers: {
      "Content-Type": tipo,
      "Content-Length": String(ate - de + 1),
      "Accept-Ranges": "bytes",
      "Cache-Control": cache,
      ...(faixa ? { "Content-Range": `bytes ${de}-${ate}/${info.size}` } : {}),
    },
  });
}
