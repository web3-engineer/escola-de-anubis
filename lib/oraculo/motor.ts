import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { executarBiblioteca, FERRAMENTA_BIBLIOTECA } from "./ferramentas";

type Msg = Anthropic.Beta.BetaMessageParam;
type Bloco = Anthropic.Beta.BetaContentBlock;

export const MODELO = "claude-opus-5-5";
const MAX_VOLTAS = 8;

export const RECUSA =
  "O Oráculo não vai responder a isso. Se você está passando por um momento difícil, não fique sozinho: o CVV atende 24 horas pelo telefone 188 (ou cvv.org.br), e em emergência ligue para o SAMU, 192.";

export type Evento = { tipo: "texto"; t: string } | { tipo: "status"; t: string };
export type Resultado = {
  /** Mensagens do turno depois da pergunta (assistant, tool_result, …), para guardar e reenviar sem editar. */
  turno: Msg[];
  blocos: Bloco[];
  texto: string;
  recusou: boolean;
  tokensEntrada: number;
  tokensSaida: number;
};

/**
 * Um turno do Oráculo: stream do Claude com busca web (servidor) e buscar_biblioteca (aqui), repetindo enquanto
 * houver ferramenta a executar ou `pause_turn`. O histórico só cresce (raciocínio preservado); se algo mudar no
 * meio da conversa, `drop_block` descarta o raciocínio antigo em vez de falhar.
 */
export async function* responder(opts: {
  cliente: Anthropic;
  sistemaFixo: string;
  pessoal: string;
  historico: Msg[];
  pergunta: string;
}): AsyncGenerator<Evento, Resultado> {
  const turno: Msg[] = [];
  const blocos: Bloco[] = [];
  const textos: string[] = [];
  let tokensEntrada = 0;
  let tokensSaida = 0;
  let terminou = false;

  for (let volta = 0; volta < MAX_VOLTAS; volta++) {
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
      tools: [{ type: "web_search_20260209", name: "web_search", max_uses: 5 }, FERRAMENTA_BIBLIOTECA],
      messages: [...opts.historico, { role: "user", content: opts.pergunta }, ...turno],
    });

    let escreveuNestaVolta = false;
    for await (const ev of stream) {
      if (ev.type === "content_block_delta" && ev.delta.type === "text_delta") {
        if (!escreveuNestaVolta && textos.length > 0) yield { tipo: "texto", t: "\n\n" };
        escreveuNestaVolta = true;
        yield { tipo: "texto", t: ev.delta.text };
      }
    }
    const msg = await stream.finalMessage();
    tokensEntrada += msg.usage.input_tokens + (msg.usage.cache_read_input_tokens ?? 0) + (msg.usage.cache_creation_input_tokens ?? 0);
    tokensSaida += msg.usage.output_tokens;

    if (msg.stop_reason === "refusal") {
      return { turno: [], blocos, texto: RECUSA, recusou: true, tokensEntrada, tokensSaida };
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

    turno.push({
      role: "user",
      content: chamadas.map((c) => {
        const r = c.name === FERRAMENTA_BIBLIOTECA.name ? executarBiblioteca(c.input) : { conteudo: `Ferramenta desconhecida: ${c.name}`, erro: true };
        return { type: "tool_result" as const, tool_use_id: c.id, content: r.conteudo, is_error: r.erro };
      }),
    });
  }

  if (!terminou) throw new Error("O Oráculo atingiu o limite de etapas antes de concluir.");
  if (!textos.join("").trim()) throw new Error("O Oráculo retornou uma resposta vazia.");
  return { turno, blocos, texto: textos.join("\n\n"), recusou: false, tokensEntrada, tokensSaida };
}
