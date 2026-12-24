import { servirArquivo } from "@/lib/midia/servir";
import { arquivoFaixa } from "@/lib/ressonancia/disco";

/** Uma música da Terra. `?baixo=1` é a mesma, mais baixa, para ficar atrás da voz nos aparelhos que não deixam mudar o volume. */
export async function GET(req: Request, ctx: RouteContext<"/api/ressonancia/faixa/[id]">) {
  const { id } = await ctx.params;
  if (!/^\d{1,12}$/.test(id)) return new Response(null, { status: 404 });
  return servirArquivo(req, arquivoFaixa(Number(id), new URL(req.url).searchParams.has("baixo")), "audio/mp4", "private, max-age=86400, immutable");
}
