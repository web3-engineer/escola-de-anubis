import { NextResponse } from "next/server";
import { lerTexto } from "@/lib/biblioteca/carregar";
import { obterSessao } from "@/lib/sessao";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { limitesVoz } from "@/lib/voz/cota";
import { sintetizarPcm } from "@/lib/voz/gemini-tts";
import { motorDoServidor } from "@/lib/voz/motor";
import { servirVoz, type DepVoz, type Reserva } from "@/lib/voz/servir";

export const runtime = "nodejs";
// Parágrafos longos viram vários pedaços de TTS (até 4 em paralelo): folga para não morrer no meio.
export const maxDuration = 300;

/** Acima disso a resposta passaria do limite de corpo da Vercel (4,5 MB): entrega por URL assinada. */
const MAX_CORPO = 4_200_000;

/** Narração de um parágrafo de livro, na voz Leda ou na do nosso servidor. 200 = MP3; 204 = nada a ler; erro → JSON com usarVozSimples. */
export async function GET(_: Request, ctx: RouteContext<"/api/voz/[obra]/[ancora]">) {
  const s = await obterSessao();
  if (!s || s.perfil.rito_etapa !== "completo" || s.perfil.suspenso) return NextResponse.json({ erro: "Entre na Escola para ouvir.", usarVozSimples: false }, { status: 401 });
  const { obra, ancora } = await ctx.params;

  const admin = criarClienteAdmin();
  const bucket = admin.storage.from("voz");
  const limites = limitesVoz();
  /** Erro de banco/arquivo vira exceção → 503 e voz simples. Nunca vira "zero" (que afrouxaria as cotas). */
  const ok = <T,>(r: { data: T; error: { message: string } | null }): T => {
    if (r.error) throw new Error(r.error.message);
    return r.data;
  };
  const dep: DepVoz = {
    limites,
    agora: () => new Date(),
    lerTraducao: (o, a) => lerTexto(o)?.secoes.find((x) => x.ancora === a)?.traducao ?? null,
    tts: (texto) => sintetizarPcm(texto),
    ttsReserva: motorDoServidor(),
    db: {
      acharCache: async (chave) => ok(await admin.from("voz_cache").select("bytes").eq("chave", chave).maybeSingle<{ bytes: number }>()),
      tocarCache: async (chave) => void ok(await admin.from("voz_cache").update({ ultimo_uso: new Date().toISOString() }).eq("chave", chave)),
      gravarCache: async (r) => void ok(await admin.from("voz_cache").upsert({ ...r, ultimo_uso: new Date().toISOString() })),
      listarCache: async () => {
        const total = ok(await admin.rpc("voz_total_bytes"));
        const antigos = ok(await admin.from("voz_cache").select("chave, bytes, ultimo_uso").order("ultimo_uso", { ascending: true }).limit(1000));
        return { total: Number(total ?? 0), antigos: antigos ?? [] };
      },
      apagarCache: async (chaves) => void ok(await admin.from("voz_cache").delete().in("chave", chaves)),
      reservar: async (userId, novo) =>
        ok(await admin.rpc("voz_reservar", { uid: userId, novo, total_min: limites.totalPorMinuto, por_min: limites.porMinuto, por_dia: limites.porDia })) as Reserva,
      trafegoDoMes: async (mes) => Number(ok(await admin.from("voz_trafego").select("bytes").eq("mes", mes).maybeSingle<{ bytes: number }>())?.bytes ?? 0),
      somarTrafego: async (mes, bytes) => Number(ok(await admin.rpc("voz_somar_trafego", { m: mes, b: bytes }))),
    },
    storage: {
      enviar: async (chave, mp3) => void ok(await bucket.upload(chave, mp3, { contentType: "audio/mpeg", upsert: true })),
      apagar: async (chaves) => void ok(await bucket.remove(chaves)),
      baixar: async (chave) => {
        const { data, error } = await bucket.download(chave);
        if (error) {
          // Arquivo sumido = linha órfã (servirVoz regenera); qualquer outro erro sobe.
          if (/not.?found|404|object not found/i.test(`${error.message} ${(error as { status?: number }).status ?? ""}`)) return null;
          throw new Error(error.message);
        }
        return new Uint8Array(await data.arrayBuffer());
      },
    },
  };

  try {
    const r = await servirVoz({ obra, ancora, userId: s.user.id }, dep);
    if (r.tipo === "vazio") return new NextResponse(null, { status: 204 });
    if (r.tipo === "erro") return NextResponse.json({ erro: r.mensagem, usarVozSimples: r.usarVozSimples }, { status: r.status });
    if (r.mp3.length > MAX_CORPO) {
      const url = ok(await bucket.createSignedUrl(r.chave, 60));
      return NextResponse.redirect(url!.signedUrl, 302);
    }
    return new NextResponse(Buffer.from(r.mp3), { status: 200, headers: { "Content-Type": "audio/mpeg", "Content-Length": String(r.mp3.length), "Cache-Control": "private, max-age=3600" } });
  } catch (e) {
    console.error("[voz]", e instanceof Error ? e.message : e);
    return NextResponse.json({ erro: "A voz da Escola não respondeu agora.", usarVozSimples: true }, { status: 503 });
  }
}
