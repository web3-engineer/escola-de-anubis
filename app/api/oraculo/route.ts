import Anthropic from "@anthropic-ai/sdk";
import { after, NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import type { Mapa } from "@/lib/astro/tipos";
import { separarCamadas } from "@/lib/oraculo/camadas";
import { citacoesDe, conferirCitacoes } from "@/lib/oraculo/citacoes";
import { criarFerramentas, pedeCaderno } from "@/lib/oraculo/ferramentas";
import { linhasDaTroca, montarHistorico, type MensagemGuardada } from "@/lib/oraculo/historico";
import { contextoFios, fiosSoltos, trocasAnteriores } from "@/lib/oraculo/lembranca";
import { citadosNaBusca, limparLinks, urlsPermitidas } from "@/lib/oraculo/links";
import { consumirTurno } from "@/lib/oraculo/fluxo";
import { ErroComTurno, MODELO, responder, type Resultado } from "@/lib/oraculo/motor";
import { escreverPergunta } from "@/lib/oraculo/pergunta";
import { contextoCeuAtual, contextoPessoal, sistemaFixo } from "@/lib/oraculo/prompt";
import type { CeuDoDia } from "@/lib/ritual/ceu";
import { calcularCeu } from "@/lib/ritual/ceu";
import { REFERENCIAS_ASTROLOGICAS } from "@/lib/oraculo/referenciasAstrologicas";
import { tiragemDeHoje } from "@/lib/ritual/hoje";
import { tiragemParaContexto } from "@/lib/ritual/leitura";
import { obterSessao } from "@/lib/sessao";

export const maxDuration = 300;

const Corpo = z.object({ threadId: z.string().uuid().optional(), pergunta: z.string().trim().min(2).max(2000), fuso: z.string().max(64).optional() });

const FUSO_PADRAO = "America/Sao_Paulo";
const INTERROMPIDA = "A resposta foi interrompida.";

/** Fuso IANA do navegador, se for um que o servidor reconhece; senão o padrão. */
function fusoValido(fuso: string | undefined): string {
  if (!fuso) return FUSO_PADRAO;
  try {
    new Intl.DateTimeFormat("pt-BR", { timeZone: fuso });
    return fuso;
  } catch {
    return FUSO_PADRAO;
  }
}

const json = (status: number, erro: string) => NextResponse.json({ erro }, { status });

/**
 * POST { threadId?, pergunta, fuso? } → NDJSON: inicio, status*, texto*, acao*, fim | erro.
 *
 * Se a pessoa sai no meio (recarrega, fecha a aba), o stream deixa de enviar sem quebrar. Antes de qualquer escrita
 * o turno para e nada se guarda; depois de uma escrita ele segue até o fim e é guardado (inteiro ou interrompido),
 * para a conversa registrar o que foi feito no app e os selos voltarem ao recarregar (ver `consumirTurno`).
 */
export async function POST(req: NextRequest) {
  const s = await obterSessao();
  if (!s) return json(401, "Entre na Escola para falar com o Oráculo.");
  if (s.perfil.rito_etapa !== "completo") return json(403, "Termine o rito de entrada primeiro.");
  if (s.perfil.suspenso) return json(403, "Sua conta está suspensa.");

  const corpo = Corpo.safeParse(await req.json().catch(() => null));
  if (!corpo.success) return json(400, "Escreva uma pergunta (até 2000 caracteres).");
  const { pergunta } = corpo.data;
  const fuso = fusoValido(corpo.data.fuso);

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
    s.supabase.from("oracle_messages").select("papel, conteudo, texto, links_validos, no_historico").eq("thread_id", threadId).order("criado_em").order("papel", { ascending: false }),
    s.supabase.from("charts").select("dados").eq("user_id", s.user.id).maybeSingle<{ dados: Mapa }>(),
    // Última tiragem do ritual; só conta como "de hoje" se o dia dela é o de hoje no fuso em que foi sorteada.
    s.supabase.from("ritual_tiragens").select("dia, fuso_iana, carta, invertida, ceu").order("dia", { ascending: false }).order("criado_em", { ascending: false }).limit(1),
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
  const lista = (anteriores ?? []) as (MensagemGuardada & { links_validos: string[] | null })[];
  const historico = montarHistorico(lista);
  // Conversa nova: Anúbis lembra das perguntas que deixou nas últimas. Sem elas, a conversa começa do mesmo jeito.
  const fios = lista.length === 0 ? contextoFios(fiosSoltos(await trocasAnteriores(s.supabase, threadId).catch(() => [])), new Date()) : "";
  const linksDaConversa = lista.flatMap((m) => m.links_validos ?? []);

  const cliente = new Anthropic();
  // Presas à sessão do membro (RLS); ler_caderno só existe se a pergunta fala do caderno.
  const ferramentas = criarFerramentas({ supabase: s.supabase, userId: s.user.id, capitulo: s.perfil.capitulo ?? 1, fuso, leCaderno: pedeCaderno(pergunta), conversa: threadId });
  const enc = new TextEncoder();
  // Falso quando a pessoa foi embora: o stream foi cancelado ou um enqueue falhou.
  let aberto = true;
  let ctrl!: ReadableStreamDefaultController<Uint8Array>;
  const corpoStream = new ReadableStream<Uint8Array>({
    start(c) {
      ctrl = c;
    },
    cancel() {
      aberto = false;
    },
  });
  const enviar = (o: object) => {
    if (!aberto) return;
    try {
      ctrl.enqueue(enc.encode(`${JSON.stringify(o)}\n`));
    } catch {
      aberto = false;
    }
  };

  /**
   * O turno corre fora do stream e fica registrado em `after`: se a pessoa sai depois de uma escrita, o resto das
   * voltas e a gravação em oracle_messages terminam mesmo com a resposta encerrada (na Vercel, via waitUntil).
   */
  const trabalho = (async () => {
    enviar({ tipo: "inicio", threadId, restantes });
    /**
     * Algo já foi escrito no app e o turno não terminou: guarda a pergunta e o turno parcial (que termina num
     * tool_result) para os selos voltarem ao recarregar. Um turno recusado continua fora do histórico do modelo.
     */
    const dono = { conversa: threadId, membro: s.user.id };
    const guardarInterrompida = async (turno: Resultado["turno"], texto: string, tokensEntrada: number, tokensSaida: number, noHistorico: boolean) => {
      const { error } = await s.supabase.from("oracle_messages").insert(linhasDaTroca({ ...dono, pergunta, turno, texto, links: [], noHistorico, tokensEntrada, tokensSaida }));
      if (error) console.error("[oraculo] Falha ao salvar o turno interrompido", error);
      else await s.supabase.from("oracle_threads").update({ atualizado_em: new Date().toISOString() }).eq("id", threadId);
    };
    try {
      const gerador = responder({
        cliente,
        sistemaFixo: sistemaFixo(),
        pessoal: `${contextoPessoal(s.perfil.nome_exibicao, mapa, s.perfil.capitulo ?? 1, tiragem)}\n\n${ceuAtual}${fios}`,
        historico,
        pergunta,
        ferramentas,
        perguntar: (p, resposta) => escreverPergunta(cliente, MODELO, p, resposta),
      });
      const r = await consumirTurno(gerador, enviar, () => aberto);
      if (!r) return; // Saiu antes de qualquer escrita: nada a guardar.
      if (r.recusou && r.acoes.length > 0) {
        // Recusa depois de uma escrita: guarda o turno parcial com a própria recusa (CVV), fora do histórico.
        await guardarInterrompida(r.turno, r.texto, r.tokensEntrada, r.tokensSaida, false);
        enviar({ tipo: "fim", texto: r.texto, camadas: separarCamadas(r.texto), recusou: true, links: [] });
        return;
      }
      const doTurno = [...new Set([...urlsPermitidas(r.blocos), ...r.links])];
      const permitidas = new Set([...linksDaConversa, ...doTurno, ...REFERENCIAS_ASTROLOGICAS.map((r) => r.fonte)]);
      // Aspas só no que foi lido neste turno, no que a busca citou, no prompt fixo no que a pessoa disse ou no que já foi citado e conferido na conversa.
      const provas = [...r.lido, ...citadosNaBusca(r.blocos), sistemaFixo(), pergunta, ...lista.flatMap((m) => (m.papel === "user" ? [m.texto ?? ""] : citacoesDe(m.texto ?? "")))];
      const texto = conferirCitacoes(limparLinks(r.texto, permitidas), provas);

      const { error: erroAoSalvar } = await s.supabase.from("oracle_messages").insert(
        linhasDaTroca({ ...dono, pergunta, turno: r.turno, texto, links: doTurno, noHistorico: !r.recusou, tokensEntrada: r.tokensEntrada, tokensSaida: r.tokensSaida }),
      );
      if (erroAoSalvar) {
        console.error("[oraculo] Falha ao salvar a conversa", erroAoSalvar);
        enviar({
          tipo: "erro",
          mensagem: r.acoes.length > 0 ? "Não foi possível salvar a resposta, mas o que o Oráculo registrou ficou guardado." : "Não foi possível salvar a resposta. Sua pergunta foi preservada para tentar novamente.",
        });
        return;
      }
      await s.supabase.from("oracle_threads").update({ atualizado_em: new Date().toISOString() }).eq("id", threadId);
      enviar({ tipo: "fim", texto, camadas: separarCamadas(texto), recusou: r.recusou, links: [...permitidas] });
    } catch (e) {
      if (e instanceof ErroComTurno) await guardarInterrompida(e.turno, INTERROMPIDA, e.tokensEntrada, e.tokensSaida, true);
      const causa = e instanceof ErroComTurno ? e.cause : e;
      const msg =
        causa instanceof Anthropic.RateLimitError
          ? "O Oráculo está sobrecarregado. Tente de novo em um minuto."
          : causa instanceof Anthropic.APIError
            ? "O Oráculo não conseguiu responder agora. Tente de novo."
            : "A conexão com o Oráculo caiu. Tente de novo.";
      console.error("[oraculo]", e);
      enviar({ tipo: "erro", mensagem: msg });
    } finally {
      if (aberto) {
        try {
          ctrl.close();
        } catch {
          aberto = false;
        }
      }
    }
  })();
  after(() => trabalho);

  return new Response(corpoStream, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" } });
}
