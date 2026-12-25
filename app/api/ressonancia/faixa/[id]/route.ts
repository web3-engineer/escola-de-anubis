import { stat } from "node:fs/promises";
import { servirArquivo } from "@/lib/midia/servir";
import { arquivoFaixa } from "@/lib/ressonancia/disco";

/**
 * Uma música da Terra, aberta a quem não entrou. `?nivel=1..4` são cópias mais baixas da mesma, para os aparelhos que não
 * deixam a página mudar o volume (`?baixo` é o nome antigo do nível 2). Faltando a cópia, vale a do nível 2, que sempre existiu.
 */
export async function GET(req: Request, ctx: RouteContext<"/api/ressonancia/faixa/[id]">) {
  const { id } = await ctx.params;
  if (!/^\d{1,12}$/.test(id)) return new Response(null, { status: 404 });
  const q = new URL(req.url).searchParams;
  const nivel = /^[1-4]$/.test(q.get("nivel") ?? "") ? Number(q.get("nivel")) : q.has("baixo") ? 2 : 0;
  const arquivo = arquivoFaixa(Number(id), nivel);
  const tem = !nivel || (await stat(arquivo).catch(() => null));
  return servirArquivo(req, tem ? arquivo : arquivoFaixa(Number(id), 2), "audio/mp4", tem ? "private, max-age=86400, immutable" : "no-store");
}
