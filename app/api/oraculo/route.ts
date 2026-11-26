import Anthropic from "@anthropic-ai/sdk";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import type { Mapa } from "@/lib/astro/tipos";
import { separarCamadas } from "@/lib/oraculo/camadas";
import { limparLinks, urlsPermitidas } from "@/lib/oraculo/links";
import { responder, type Resultado } from "@/lib/oraculo/motor";
import { contextoCeuAtual, contextoPessoal, sistemaFixo } from "@/lib/oraculo/prompt";
import type { CeuDoDia } from "@/lib/ritual/ceu";
import { calcularCeu } from "@/lib/ritual/ceu";
import { REFERENCIAS_ASTROLOGICAS } from "@/lib/oraculo/referenciasAstrologicas";
import { tiragemDeHoje } from "@/lib/ritual/hoje";
import { tiragemParaContexto } from "@/lib/ritual/leitura";
import { obterSessao } from "@/lib/sessao";

export const maxDuration = 300;

const Corpo = z.object({ threadId: z.string().uuid().optional(), pergunta: z.string().trim().min(2).max(2000) });

const json = (status: number, erro: string) => NextResponse.json({ erro }, { status });

/** POST { threadId?, pergunta } → NDJSON: inicio, status*, texto*, fim | erro. */
export async function POST(req: NextRequest) {
  const s = await obterSessao();
  if (!s) return json(401, "Entre na Escola para falar com o Oráculo.");
  if (s.perfil.rito_etapa !== "completo") return json(403, "Termine o rito de entrada primeiro.");
  if (s.perfil.suspenso) return json(403, "Sua conta está suspensa.");

  const corpo = Corpo.safeParse(await req.json().catch(() => null));
  if (!corpo.success) return json(400, "Escreva uma pergunta (até 2000 caracteres).");
  const { pergunta } = corpo.data;

  if (!process.env.ANTHROPIC_API_KEY) return json(503, "O Oráculo ainda não foi desperto: falta a chave da Anthropic no servidor.");

  // Reserva a vaga no banco ANTES de chamar o Claude (atômico; apagar mensagens não devolve a cota).
  const { data: reserva, error: erroReserva } = await s.supabase.rpc("reservar_pergunta");
  if (erroReserva) return json(500, "Não consegui falar com o Oráculo agora.");
  if (reserva === null) return json(429, "Você já fez as perguntas de hoje. O Oráculo volta a ouvir à meia-noite.");
  const restantes = reserva === -1 ? null : (reserva as number);

  // Conversa: existente (do próprio usuário, garantido pelo RLS) ou nova.
  let threadId = corpo.data.threadId;
  if (threadId) {
    const { data } = await s.supabase.from("oracle_threads").select("id").eq("id", threadId).maybeSingle();
    if (!data) return json(404, "Conversa não encontrada.");
  } else {
    const { data, error } = await s.supabase
      .from("oracle_threads")
      .insert({ user_id: s.user.id, titulo: pergunta.slice(0, 80) })
      .select("id")
      .single<{ id: string }>();
    if (error || !data) return json(500, "Não consegui abrir a conversa.");
    threadId = data.id;
  }

  const [{ data: anteriores, error: erroHistorico }, { data: chart }, { data: tiragens }] = await Promise.all([
    s.supabase.from("oracle_messages").select("papel, conteudo, links_validos, no_historico").eq("thread_id", threadId).order("criado_em").order("papel", { ascending: false }),
    s.supabase.from("charts").select("dados").eq("user_id", s.user.id).maybeSingle<{ dados: Mapa }>(),
    // Última tiragem do ritual; só conta como "de hoje" se o dia dela é o de hoje no fuso em que foi sorteada.
    s.supabase.from("ritual_tiragens").select("dia, fuso_iana, carta, invertida, ceu").order("dia", { ascending: false }).limit(1),
  ]);
  if (erroHistorico) {
    console.error("[oraculo] Falha ao ler a conversa", erroHistorico);
    return json(500, "Não foi possível carregar esta conversa. Tente novamente.");
  }
  const deHoje = tiragemDeHoje(tiragens?.[0] as { dia: string; fuso_iana: string; carta: number; invertida: boolean; ceu: CeuDoDia } | undefined, new Date());
  const mapa = chart?.dados ?? null;
  const tiragem = deHoje ? tiragemParaContexto(mapa?.horaConhecida ? deHoje : { ...deHoje, ceu: { ...deHoje.ceu, transito: null } }) : null;
  const agora = new Date();
  const ceuAtual = contextoCeuAtual(calcularCeu(agora, mapa), agora);
  type Anterior = { papel: string; conteudo: unknown; links_validos: string[] | null; no_historico: boolean };
  const lista = (anteriores ?? []) as Anterior[];
  // Perguntas recusadas ficam na tela, mas não voltam para o modelo.
  const historico = lista
    .filter((m) => m.no_historico)
    .flatMap((m) => (m.papel === "user" ? [m.conteudo as Anthropic.Beta.BetaMessageParam] : (m.conteudo as Anthropic.Beta.BetaMessageParam[])));
  const linksDaConversa = lista.flatMap((m) => m.links_validos ?? []);

  const cliente = new Anthropic();
  const enc = new TextEncoder();
  const corpoStream = new ReadableStream({
    async start(ctrl) {
      const enviar = (o: object) => ctrl.enqueue(enc.encode(`${JSON.stringify(o)}\n`));
      enviar({ tipo: "inicio", threadId, restantes });
      try {
        const gerador = responder({
          cliente,
          sistemaFixo: sistemaFixo(),
          pessoal: `${contextoPessoal(s.perfil.nome_exibicao, mapa, s.perfil.capitulo ?? 1, tiragem)}\n\n${ceuAtual}`,
          historico,
          pergunta,
        });
        let passo = await gerador.next();
        while (!passo.done) {
          enviar(passo.value);
          passo = await gerador.next();
        }
        const r: Resultado = passo.value;
        const permitidas = new Set([...linksDaConversa, ...urlsPermitidas(r.blocos), ...REFERENCIAS_ASTROLOGICAS.map((r) => r.fonte)]);
        const texto = limparLinks(r.texto, permitidas);

        const { error: erroAoSalvar } = await s.supabase.from("oracle_messages").insert([
          { thread_id: threadId, user_id: s.user.id, papel: "user", conteudo: { role: "user", content: pergunta }, texto: pergunta, no_historico: !r.recusou },
          {
            thread_id: threadId,
            user_id: s.user.id,
            papel: "assistant",
            conteudo: r.turno,
            texto,
            links_validos: [...urlsPermitidas(r.blocos)],
            no_historico: !r.recusou,
            tokens_entrada: r.tokensEntrada,
            tokens_saida: r.tokensSaida,
          },
        ]);
        if (erroAoSalvar) {
          console.error("[oraculo] Falha ao salvar a conversa", erroAoSalvar);
          enviar({ tipo: "erro", mensagem: "Não foi possível salvar a resposta. Sua pergunta foi preservada para tentar novamente." });
          return;
        }
        await s.supabase.from("oracle_threads").update({ atualizado_em: new Date().toISOString() }).eq("id", threadId);
        enviar({ tipo: "fim", texto, camadas: separarCamadas(texto), recusou: r.recusou, links: [...permitidas] });
      } catch (e) {
        const msg =
          e instanceof Anthropic.RateLimitError
            ? "O Oráculo está sobrecarregado. Tente de novo em um minuto."
            : e instanceof Anthropic.APIError
              ? "O Oráculo não conseguiu responder agora. Tente de novo."
              : "A conexão com o Oráculo caiu. Tente de novo.";
        console.error("[oraculo]", e);
        enviar({ tipo: "erro", mensagem: msg });
      } finally {
        ctrl.close();
      }
    },
  });

  return new Response(corpoStream, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" } });
}
