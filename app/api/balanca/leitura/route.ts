import Anthropic from "@anthropic-ai/sdk";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import type { Pesagem } from "@/lib/balanca/acoes";
import { listarDeclaracoes } from "@/lib/balanca/declaracoes";
import { listarPesagens } from "@/lib/balanca/consultas";
import { processarLeitura } from "@/lib/balanca/leitura";
import { obterSessao } from "@/lib/sessao";

export const maxDuration = 120;

const Corpo = z.object({ pesagemId: z.string().uuid() });
const json = (status: number, erro: string) => NextResponse.json({ erro }, { status });

/** POST { pesagemId } → NDJSON: texto*, fim | erro. */
export async function POST(req: NextRequest) {
  // Como a rota do Oráculo: resposta JSON em vez de redirecionamento (exigirMembro redireciona).
  const s = await obterSessao();
  if (!s) return json(401, "Entre na Escola para pedir a leitura de Anúbis.");
  if (s.perfil.rito_etapa !== "completo") return json(403, "Termine o rito de entrada primeiro.");
  if (s.perfil.suspenso) return json(403, "Sua conta está suspensa.");

  const corpo = Corpo.safeParse(await req.json().catch(() => null));
  if (!corpo.success) return json(400, "Pesagem inválida.");
  const { pesagemId } = corpo.data;

  const eventos = processarLeitura({
    temChave: Boolean(process.env.ANTHROPIC_API_KEY),
    pesagemId,
    declaracoes: listarDeclaracoes(),
    carregar: async () => {
      const [{ data: hoje }, anteriores] = await Promise.all([
        s.supabase.from("pesagens").select("id, dia, fuso_iana, ciclo_pos, respostas, leitura, leituras_no_dia").eq("id", pesagemId).maybeSingle<Pesagem & { fuso_iana: string }>(),
        listarPesagens(s.supabase, 30),
      ]);
      return { hoje: hoje ?? null, anteriores: anteriores.slice(0, 6) };
    },
    reservar: async (id) => {
      const { error } = await s.supabase.rpc("pesagem_reservar_leitura", { p_id: id });
      return { erro: error?.message ?? null };
    },
    guardar: async (id, texto) => {
      const { data, error } = await s.supabase.rpc("pesagem_guardar_leitura", { p_id: id, p_texto: texto });
      return { leiturasDepois: typeof data === "number" ? data : null, erro: error?.message ?? null };
    },
    criarCliente: () => new Anthropic(),
  });

  const enc = new TextEncoder();
  const corpoStream = new ReadableStream({
    async start(ctrl) {
      try {
        for await (const ev of eventos) ctrl.enqueue(enc.encode(`${JSON.stringify(ev)}\n`));
      } finally {
        ctrl.close();
      }
    },
  });
  return new Response(corpoStream, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" } });
}
