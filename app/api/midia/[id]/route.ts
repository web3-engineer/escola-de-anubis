import { open } from "node:fs/promises";
import { CAMPOS_MIDIA, estadoParaTela, type LinhaMidia } from "@/lib/midia/consultas";
import { apagarMidia, bruto, ehId, enfileirar, tamanhoDe } from "@/lib/midia/disco";
import { prepararFila } from "@/lib/midia/preparar";
import { PEDACO } from "@/lib/midia/regras";
import { membroDaApi, NEGADO } from "@/lib/midia/sessao";
import { criarClienteAdmin } from "@/lib/supabase/admin";

type Ctx = RouteContext<"/api/midia/[id]">;
type Minha = LinhaMidia & { tamanho: number };
const SUMIU = () => Response.json({ erro: "Este envio não existe mais. Comece de novo." }, { status: 404 });

/** A mídia, só se for de quem pede. */
async function minha(ctx: Ctx) {
  const s = await membroDaApi();
  if (!s) return { resposta: NEGADO() };
  const { id } = await ctx.params;
  if (!ehId(id)) return { resposta: SUMIU() };
  const { data, error } = await s.supabase.from("midias").select(`${CAMPOS_MIDIA}, tamanho, erro`).eq("id", id).eq("dono", s.user.id).maybeSingle();
  if (error) return { resposta: Response.json({ erro: "Tente de novo." }, { status: 503 }) };
  return data ? { m: data as unknown as Minha } : { resposta: SUMIU() };
}

/** Em que ponto está. */
export async function GET(_: Request, ctx: Ctx) {
  const { m, resposta } = await minha(ctx);
  return m ? Response.json(estadoParaTela(m), { headers: { "Cache-Control": "no-store" } }) : resposta;
}

/** Um pedaço, a partir de `pos`. Se a conexão caiu no meio, `recebido` diz de onde continuar. */
export async function PUT(req: Request, ctx: Ctx) {
  const { m, resposta } = await minha(ctx);
  if (!m) return resposta;
  if (m.estado !== "subindo") return Response.json({ recebido: m.tamanho });
  const arquivo = bruto(m.dono, m.id);
  const tem = await tamanhoDe(arquivo);
  if (tem === null) return SUMIU();
  const pos = Number(new URL(req.url).searchParams.get("pos"));
  if (!Number.isInteger(pos) || pos !== tem) return Response.json({ recebido: tem }, { status: 409 });
  const corpo = Buffer.from(await req.arrayBuffer());
  if (!corpo.length || corpo.length > PEDACO || pos + corpo.length > m.tamanho) return Response.json({ erro: "Pedaço inválido.", recebido: tem }, { status: 400 });
  // Escreve no lugar certo: dois envios do mesmo pedaço ao mesmo tempo dão no mesmo arquivo.
  const f = await open(arquivo, "r+");
  try {
    for (let escrito = 0; escrito < corpo.length; ) escrito += (await f.write(corpo, escrito, corpo.length - escrito, pos + escrito)).bytesWritten;
  } finally {
    await f.close();
  }
  const recebido = pos + corpo.length;
  if (recebido === m.tamanho) {
    const { error } = await criarClienteAdmin().from("midias").update({ estado: "preparando" }).eq("id", m.id).eq("estado", "subindo");
    if (error) return Response.json({ erro: "Tente de novo.", recebido }, { status: 503 });
    await enfileirar(m.id);
    // No servidor quem converte é outro processo (jobs/midias.ts); no desenvolvimento, este mesmo.
    if (process.env.NODE_ENV !== "production") void prepararFila().catch((e) => console.error("Fila de mídia:", e instanceof Error ? e.message : "falha"));
  }
  return Response.json({ recebido });
}

/** Desistiu antes de publicar. */
export async function DELETE(_: Request, ctx: Ctx) {
  const { m, resposta } = await minha(ctx);
  if (!m) return resposta;
  const admin = criarClienteAdmin();
  const usos = await Promise.all((["post_images", "stories"] as const).map((t) => admin.from(t).select("id", { count: "exact", head: true }).eq("midia_id", m.id)));
  if (usos.some((u) => u.error || u.count)) return Response.json({ erro: "Esta mídia já foi publicada." }, { status: 409 });
  await admin.from("midias").delete().eq("id", m.id);
  await apagarMidia(m.dono, m.id);
  return new Response(null, { status: 204 });
}
