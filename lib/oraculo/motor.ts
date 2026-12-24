import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { oQueComeca, oQueLeu } from "./espera";
import type { ResultadoFerramenta } from "./ferramentas";
import { ehCuidado, terminaPerguntando } from "./pergunta";
import { ehEscrita } from "./selos";

type Msg = Anthropic.Beta.BetaMessageParam;
type Bloco = Anthropic.Beta.BetaContentBlock;

export const MODELO = "claude-opus-5-5";
const MAX_VOLTAS = 8;
/** Uma resposta faz no máximo 2 escritas (caderno, carta do dia); as tentativas seguintes voltam com erro. */
export const LIMITE_ESCRITAS = 2;
const AVISO_LIMITE = `Limite de ${LIMITE_ESCRITAS} registros por resposta.`;

export const RECUSA =
  "O Oráculo não vai responder a isso. Se você está passando por um momento difícil, não fique sozinho: o CVV atende 24 horas pelo telefone 188 (ou cvv.org.br), e em emergência ligue para o SAMU, 192.";

export type Acao = { nome: string; rotulo: string; href: string };
export type Evento = { tipo: "texto"; t: string } | { tipo: "status"; t: string } | ({ tipo: "acao" } & Acao);
export type Resultado = {
  /** Mensagens do turno depois da pergunta (assistant, tool_result, …), para guardar e reenviar sem editar. */
  turno: Msg[];
  blocos: Bloco[];
  texto: string;
  recusou: boolean;
  /** Escritas que deram certo neste turno (viram selos na conversa). */
  acoes: Acao[];
  /** Endereços externos que as ferramentas trouxeram (além da busca web, que se lê nos blocos). */
  links: string[];
  /** O que foi lido neste turno: a prova das citações. */
  lido: string[];
  tokensEntrada: number;
  tokensSaida: number;
};

/** Ferramentas do cliente, criadas por pedido e presas à sessão do membro (`criarFerramentas`). */
export type Ferramentas = {
  definicoes: Anthropic.Beta.BetaTool[];
  executar(nome: string, input: unknown): Promise<ResultadoFerramenta>;
};

/**
 * Falha depois de uma escrita bem-sucedida: o que foi escrito já está no banco, então a rota guarda o turno
 * parcial (para os selos) em vez de descartá-lo. `cause` é o erro original.
 */
export class ErroComTurno extends Error {
  constructor(
    cause: unknown,
    readonly turno: Msg[],
    readonly acoes: Acao[],
    readonly tokensEntrada: number,
    readonly tokensSaida: number,
  ) {
    super(cause instanceof Error ? cause.message : "O turno do Oráculo foi interrompido.", { cause });
    this.name = "ErroComTurno";
  }
}

/**
 * As ferramentas que o Oráculo já usava antes do harness: só a Biblioteca (a busca web é do servidor), sem
 * `eager_input_streaming`, exatamente como ia nos pedidos que a API já aceitava.
 */
function ferramentasBasicas(definicoes: Anthropic.Beta.BetaTool[]): Anthropic.Beta.BetaTool[] {
  return definicoes
    .filter((d) => d.name === "buscar_biblioteca")
    .map((d) => {
      const copia = { ...d };
      delete copia.eager_input_streaming;
      return copia;
    });
}

/** Turno parcial seguro para reenviar: termina no último resultado de ferramenta, sem `assistant` pela metade. */
function turnoParcial(turno: Msg[]): Msg[] {
  const parcial = [...turno];
  while (parcial.length > 0 && parcial[parcial.length - 1]!.role === "assistant") parcial.pop();
  return parcial;
}

/**
 * Um turno do Oráculo: stream do Claude com busca web (servidor) e as ferramentas injetadas (aqui), repetindo
 * enquanto houver ferramenta a executar ou `pause_turn`. O histórico só cresce (raciocínio preservado); se algo
 * mudar no meio da conversa, `drop_block` descarta o raciocínio antigo em vez de falhar.
 *
 * Chamadas paralelas rodam em ordem e voltam juntas numa só mensagem. Só executa com `stop_reason: "tool_use"`
 * (com eager input streaming, uma resposta cortada pode trazer entrada incompleta). Escritas além de
 * `LIMITE_ESCRITAS` voltam com `is_error`. Se algo falhar depois de uma escrita, lança `ErroComTurno`.
 */
export async function* responder(opts: {
  cliente: Anthropic;
  sistemaFixo: string;
  pessoal: string;
  historico: Msg[];
  pergunta: string;
  ferramentas: Ferramentas;
  /** Chamada quando a resposta terminou sem pergunta: escreve a que falta (null: deixa como está). */
  perguntar?: (pergunta: string, resposta: string) => Promise<{ texto: string; entrada: number; saida: number } | null>;
}): AsyncGenerator<Evento, Resultado> {
  const turno: Msg[] = [];
  const blocos: Bloco[] = [];
  const textos: string[] = [];
  const acoes: Acao[] = [];
  const links: string[] = [];
  const lido: string[] = [];
  let escritas = 0;
  let tokensEntrada = 0;
  let tokensSaida = 0;
  let terminou = false;
  /** Já saiu texto desta volta para a tela (então ela não pode ser repetida). */
  let emitiu = false;

  /** Uma volta: stream do Claude com as ferramentas dadas, repassando o texto; devolve a mensagem final. */
  async function* umaVolta(definicoes: Anthropic.Beta.BetaTool[]): AsyncGenerator<Evento, Anthropic.Beta.BetaMessage> {
    const stream = opts.cliente.beta.messages.stream({
      model: MODELO,
      max_tokens: 32000,
      betas: ["server-side-fallback-2026-07-01", "thinking-binding-controls-2026-08-01"],
      fallbacks: "default",
      thinking: { type: "adaptive", block_binding: { prefix_mismatch_behavior: "drop_block" } },
      output_config: { effort: "medium" },
      system: [
        { type: "text", text: opts.sistemaFixo, cache_control: { type: "ephemeral" } },
        { type: "text", text: opts.pessoal },
      ],
      tools: [{ type: "web_search_20260209", name: "web_search", max_uses: 5 }, ...definicoes],
      messages: [...opts.historico, { role: "user", content: opts.pergunta }, ...turno],
    });

    let escreveuNestaVolta = false;
    for await (const ev of stream) {
      if (ev.type === "content_block_start" && (ev.content_block.type === "tool_use" || ev.content_block.type === "server_tool_use")) {
        const t = oQueComeca(ev.content_block.name);
        if (t) yield { tipo: "status", t };
      }
      if (ev.type === "content_block_delta" && ev.delta.type === "text_delta") {
        if (!escreveuNestaVolta && textos.length > 0) yield { tipo: "texto", t: "\n\n" };
        escreveuNestaVolta = true;
        emitiu = true;
        yield { tipo: "texto", t: ev.delta.text };
      }
    }
    return stream.finalMessage();
  }

  let definicoes = opts.ferramentas.definicoes;
  try {
    for (let volta = 0; volta < MAX_VOLTAS; volta++) {
      let msg: Anthropic.Beta.BetaMessage;
      try {
        msg = yield* umaVolta(definicoes);
      } catch (e) {
        // Rede de segurança: se a API recusar (400) o primeiro pedido com as ferramentas novas, o Oráculo não cai
        // para todo mundo; repete esta volta uma vez só com as ferramentas de antes (busca web e Biblioteca).
        const basicas = ferramentasBasicas(definicoes);
        if (volta > 0 || emitiu || !(e instanceof Anthropic.BadRequestError) || basicas.length === definicoes.length) throw e;
        console.error("[oraculo] ferramentas novas recusadas pela API", e.message);
        definicoes = basicas;
        msg = yield* umaVolta(definicoes);
      }
      tokensEntrada += msg.usage.input_tokens + (msg.usage.cache_read_input_tokens ?? 0) + (msg.usage.cache_creation_input_tokens ?? 0);
      tokensSaida += msg.usage.output_tokens;

      if (msg.stop_reason === "refusal") {
        // Sem escrita, nada do turno fica; com escrita, o turno parcial fica para os selos.
        return { turno: acoes.length > 0 ? turnoParcial(turno) : [], blocos, texto: RECUSA, recusou: true, acoes, links, lido, tokensEntrada, tokensSaida };
      }

      blocos.push(...msg.content);
      turno.push({ role: "assistant", content: msg.content });
      const texto = msg.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
      if (texto.trim()) textos.push(texto);

      if (msg.stop_reason === "pause_turn") continue;
      const chamadas = msg.content.filter((b): b is Anthropic.Beta.BetaToolUseBlock => b.type === "tool_use");
      if (msg.stop_reason !== "tool_use" || chamadas.length === 0) {
        terminou = msg.stop_reason === "end_turn";
        break;
      }

      const resultados: Anthropic.Beta.BetaToolResultBlockParam[] = [];
      for (const c of chamadas) {
        const passou = ehEscrita(c.name) && ++escritas > LIMITE_ESCRITAS;
        const r: ResultadoFerramenta = passou ? { conteudo: AVISO_LIMITE, erro: true } : await opts.ferramentas.executar(c.name, c.input);
        if (!r.erro) {
          lido.push(r.prova ?? r.conteudo);
          links.push(...(r.links ?? []));
          const t = oQueLeu(c.name, r.conteudo);
          if (t) yield { tipo: "status", t };
        }
        if (r.acao && !r.erro) {
          acoes.push(r.acao);
          yield { tipo: "acao", ...r.acao };
        }
        resultados.push({ type: "tool_result", tool_use_id: c.id, content: r.conteudo, is_error: r.erro });
      }
      turno.push({ role: "user", content: resultados });
    }

    if (!terminou) throw new Error("O Oráculo atingiu o limite de etapas antes de concluir.");
    if (!textos.join("").trim()) throw new Error("O Oráculo retornou uma resposta vazia.");

    // Anúbis nunca encerra a conversa: sem pergunta no fim, escreve a que falta. Se falhar, a resposta vale assim mesmo.
    const dito = textos.join("\n\n");
    if (opts.perguntar && !terminaPerguntando(dito) && !ehCuidado(dito)) {
      const q = await opts.perguntar(opts.pergunta, dito).catch((e) => void console.error("[oraculo] pergunta final", e instanceof Error ? e.message : e));
      const ultima = turno.at(-1);
      if (q && ultima?.role === "assistant" && Array.isArray(ultima.content)) {
        turno[turno.length - 1] = { role: "assistant", content: [...ultima.content, { type: "text", text: `\n\n${q.texto}` }] };
        textos.push(q.texto);
        tokensEntrada += q.entrada;
        tokensSaida += q.saida;
        yield { tipo: "texto", t: `\n\n${q.texto}` };
      }
    }
  } catch (e) {
    if (acoes.length > 0) throw new ErroComTurno(e, turnoParcial(turno), acoes, tokensEntrada, tokensSaida);
    throw e;
  }
  return { turno, blocos, texto: textos.join("\n\n"), recusou: false, acoes, links, lido, tokensEntrada, tokensSaida };
}
