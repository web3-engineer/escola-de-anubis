import { lerObraDaPessoa } from "@/lib/livros/obra";
import { membroDaApi } from "@/lib/midia/sessao";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { limitesVoz } from "@/lib/voz/cota";
import { avisarOuvinte, guardarAudio, lerAudio, limparAudios } from "@/lib/voz/guardado";
import { motoresDeVoz } from "@/lib/voz/motor";
import { servirVoz, type Reserva } from "@/lib/voz/servir";
import { ehVoz, VOZ_PADRAO } from "@/lib/voz/vozes";

/** Narração de um trecho, na voz pedida (?voz=toth). 200 = MP3; 204 = nada a ler; erro → JSON com usarVozSimples. */
export async function GET(req: Request, ctx: RouteContext<"/api/voz/[obra]/[ancora]">) {
  const s = await membroDaApi();
  if (!s) return Response.json({ erro: "Entre na Escola para ouvir.", usarVozSimples: false }, { status: 401 });
  const { obra, ancora } = await ctx.params;
  const pedida = new URL(req.url).searchParams.get("voz");
  const limites = limitesVoz();
  try {
    const r = await servirVoz({ obra, ancora, userId: s.user.id, voz: ehVoz(pedida) ? pedida : VOZ_PADRAO }, {
      lerTrecho: async (o, a) => {
        const livro = await lerObraDaPessoa(s.supabase, s.user.id, o);
        const texto = livro?.secoes.find((x) => x.ancora === a)?.traducao;
        return livro && texto !== undefined ? { texto, idioma: livro.idioma } : null;
      },
      motores: motoresDeVoz(),
      reservar: async (uid) => {
        const { data, error } = await criarClienteAdmin().rpc("voz_reservar", { uid, novo: true, total_min: 1000, por_min: limites.porMinuto, por_dia: limites.porDia });
        if (error) throw new Error(error.message);
        return data as Reserva;
      },
      avisar: avisarOuvinte,
      audios: { ler: lerAudio, guardar: guardarAudio },
    });
    void limparAudios(limites).catch((e: unknown) => console.error("[voz] limpeza:", e instanceof Error ? e.message : e));
    if (r.tipo === "vazio") return new Response(null, { status: 204 });
    if (r.tipo === "erro") return Response.json({ erro: r.mensagem, usarVozSimples: r.usarVozSimples }, { status: r.status });
    return new Response(Buffer.from(r.mp3), { headers: { "Content-Type": "audio/mpeg", "Content-Length": String(r.mp3.length), "Cache-Control": "private, max-age=3600" } });
  } catch (e) {
    console.error("[voz]", e instanceof Error ? e.message : e);
    return Response.json({ erro: "A voz da Escola não respondeu agora.", usarVozSimples: true }, { status: 503 });
  }
}
