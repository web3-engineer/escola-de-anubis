import { z } from "zod";
import { apagarMidia, cabe, criarPasta } from "@/lib/midia/disco";
import { REGRAS } from "@/lib/midia/regras";
import { membroDaApi, NEGADO } from "@/lib/midia/sessao";
import { criarClienteAdmin } from "@/lib/supabase/admin";

const Pedido = z.object({ tipo: z.enum(["video", "audio"]), tamanho: z.number().int().positive() });
/** Envios por pessoa em 24 horas. */
const POR_DIA = 40;

/** Abre um envio de vídeo ou áudio e devolve o id. Os pedaços vão para /api/midia/<id>. */
export async function POST(req: Request) {
  const s = await membroDaApi();
  if (!s) return NEGADO();
  const p = Pedido.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ erro: "Este arquivo não serve. Tente outro." }, { status: 400 });
  const { tipo, tamanho } = p.data;
  if (tamanho > REGRAS[tipo].bytes) return Response.json({ erro: `O arquivo passa de ${REGRAS[tipo].peso}.` }, { status: 413 });
  const admin = criarClienteAdmin();
  const { count, error: e1 } = await admin.from("midias").select("id", { count: "exact", head: true }).eq("dono", s.user.id).eq("origem", "envio").gte("criada_em", new Date(Date.now() - 86_400_000).toISOString());
  if (e1) return Response.json({ erro: "Não consegui começar o envio. Tente de novo." }, { status: 503 });
  if ((count ?? 0) >= POR_DIA) return Response.json({ erro: "Você já enviou bastante hoje. Volte amanhã." }, { status: 429 });
  if (!(await cabe(tamanho))) {
    console.error("Disco quase cheio: envio de mídia recusado.");
    return Response.json({ erro: "A Escola está sem espaço para vídeos agora. Fotos e textos continuam." }, { status: 507 });
  }
  const { data, error } = await admin.from("midias").insert({ dono: s.user.id, tipo, tamanho }).select("id").single<{ id: string }>();
  if (error || !data) return Response.json({ erro: "Não consegui começar o envio. Tente de novo." }, { status: 503 });
  try {
    await criarPasta(s.user.id, data.id);
  } catch (e) {
    console.error("Pasta de mídia:", e instanceof Error ? e.message : "falha");
    await admin.from("midias").delete().eq("id", data.id);
    await apagarMidia(s.user.id, data.id);
    return Response.json({ erro: "Não consegui começar o envio. Tente de novo." }, { status: 503 });
  }
  return Response.json({ id: data.id });
}
