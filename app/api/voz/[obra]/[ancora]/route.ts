import { NextResponse } from "next/server";
import { lerTexto } from "@/lib/biblioteca/carregar";
import { obterSessao } from "@/lib/sessao";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { limitesVoz } from "@/lib/voz/cota";
import { sintetizarPcm } from "@/lib/voz/gemini-tts";
import { servirVoz, type DepVoz } from "@/lib/voz/servir";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Narração (voz Leda) de um parágrafo de livro. 302 → MP3 assinado; 204 = nada a ler; erro → JSON com usarVozSimples. */
export async function GET(_: Request, ctx: RouteContext<"/api/voz/[obra]/[ancora]">) {
  const s = await obterSessao();
  if (!s || s.perfil.rito_etapa !== "completo" || s.perfil.suspenso) return NextResponse.json({ erro: "Entre na Escola para ouvir.", usarVozSimples: false }, { status: 401 });
  const { obra, ancora } = await ctx.params;

  const admin = criarClienteAdmin();
  const bucket = admin.storage.from("voz");
  const falhou = (e: { message: string } | null) => {
    if (e) throw new Error(e.message);
  };
  const dep: DepVoz = {
    limites: limitesVoz(),
    agora: () => new Date(),
    lerTraducao: (o, a) => lerTexto(o)?.secoes.find((x) => x.ancora === a)?.traducao ?? null,
    tts: (texto) => sintetizarPcm(texto),
    db: {
      acharCache: async (chave) => (await admin.from("voz_cache").select("bytes").eq("chave", chave).maybeSingle<{ bytes: number }>()).data,
      tocarCache: async (chave) => falhou((await admin.from("voz_cache").update({ ultimo_uso: new Date().toISOString() }).eq("chave", chave)).error),
      gravarCache: async (r) => falhou((await admin.from("voz_cache").upsert({ ...r, ultimo_uso: new Date().toISOString() })).error),
      listarCache: async () => {
        const { data: total } = await admin.rpc("voz_total_bytes");
        const { data: antigos } = await admin.from("voz_cache").select("chave, bytes, ultimo_uso").order("ultimo_uso", { ascending: true }).limit(1000);
        return { total: Number(total ?? 0), antigos: antigos ?? [] };
      },
      apagarCache: async (chaves) => falhou((await admin.from("voz_cache").delete().in("chave", chaves)).error),
      contarPedidos: async (userId, desde) =>
        (await admin.from("voz_pedidos").select("id", { count: "exact", head: true }).eq("user_id", userId).gte("criado_em", desde.toISOString())).count ?? 0,
      registrarPedido: async (userId) => falhou((await admin.from("voz_pedidos").insert({ user_id: userId })).error),
      trafegoDoMes: async (mes) => Number((await admin.from("voz_trafego").select("bytes").eq("mes", mes).maybeSingle<{ bytes: number }>()).data?.bytes ?? 0),
      somarTrafego: async (mes, bytes) => Number((await admin.rpc("voz_somar_trafego", { m: mes, b: bytes })).data ?? 0),
    },
    storage: {
      enviar: async (chave, mp3) => falhou((await bucket.upload(chave, mp3, { contentType: "audio/mpeg", upsert: true })).error),
      apagar: async (chaves) => falhou((await bucket.remove(chaves)).error),
      urlAssinada: async (chave) => {
        const { data, error } = await bucket.createSignedUrl(chave, 60);
        falhou(error);
        return data!.signedUrl;
      },
    },
  };

  try {
    const r = await servirVoz({ obra, ancora, userId: s.user.id }, dep);
    if (r.tipo === "url") return NextResponse.redirect(r.url, 302);
    if (r.tipo === "vazio") return new NextResponse(null, { status: 204 });
    return NextResponse.json({ erro: r.mensagem, usarVozSimples: r.usarVozSimples }, { status: r.status });
  } catch (e) {
    console.error("[voz]", e instanceof Error ? e.message : e);
    return NextResponse.json({ erro: "A voz da Escola não respondeu agora.", usarVozSimples: true }, { status: 503 });
  }
}
