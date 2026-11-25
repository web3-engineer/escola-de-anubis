import type Anthropic from "@anthropic-ai/sdk";
import { describe, expect, it } from "vitest";
import { RECUSA, responder, type Evento, type Resultado } from "./motor";

type Resposta = { content: unknown[]; stop_reason: string };

/** Cliente falso: cada chamada a stream() devolve a próxima resposta, emitindo os deltas de texto. */
function clienteFalso(respostas: Resposta[]) {
  const pedidos: { messages: unknown[] }[] = [];
  const cliente = {
    beta: {
      messages: {
        stream(params: { messages: unknown[] }) {
          pedidos.push(structuredClone(params));
          const r = respostas.shift()!;
          const eventos = (r.content as { type: string; text?: string }[]).flatMap((b, i) => [
            { type: "content_block_start", index: i, content_block: b },
            ...(b.type === "text" ? [{ type: "content_block_delta", index: i, delta: { type: "text_delta", text: b.text } }] : []),
          ]);
          return {
            async *[Symbol.asyncIterator]() {
              yield* eventos;
            },
            finalMessage: async () => ({ ...r, usage: { input_tokens: 10, output_tokens: 5 } }),
          };
        },
      },
    },
  } as unknown as Anthropic;
  return { cliente, pedidos };
}

async function rodar(cliente: Anthropic) {
  const g = responder({ cliente, sistemaFixo: "S", pessoal: "P", historico: [], pergunta: "o que é a vontade?" });
  const eventos: Evento[] = [];
  let p = await g.next();
  while (!p.done) {
    eventos.push(p.value);
    p = await g.next();
  }
  return { eventos, r: p.value as Resultado };
}

describe("motor do Oráculo", () => {
  it("executa buscar_biblioteca, devolve o tool_result e continua até o fim", async () => {
    const { cliente, pedidos } = clienteFalso([
      { content: [{ type: "text", text: "Vou consultar." }, { type: "tool_use", id: "t1", name: "buscar_biblioteca", input: { consulta: "vontade" } }], stop_reason: "tool_use" },
      { content: [{ type: "text", text: "## Antiga\nA Lei." }], stop_reason: "end_turn" },
    ]);
    const { eventos, r } = await rodar(cliente);
    expect(eventos.every((e) => e.tipo !== "status")).toBe(true);
    expect(r.texto).toBe("Vou consultar.\n\n## Antiga\nA Lei.");
    expect(r.turno.map((m) => m.role)).toEqual(["assistant", "user", "assistant"]);
    const resultado = (r.turno[1]!.content as { type: string; content: string; is_error: boolean }[])[0]!;
    expect(resultado.type).toBe("tool_result");
    expect(resultado.is_error).toBe(false);
    expect(resultado.content).toContain("verdadeira-vontade");
    // A segunda chamada reenvia o histórico sem editar: pergunta, assistant, tool_result.
    expect(pedidos[1]!.messages).toHaveLength(3);
  });

  it("pause_turn continua o turno com o mesmo histórico acrescido", async () => {
    const { cliente, pedidos } = clienteFalso([
      { content: [{ type: "server_tool_use", id: "s1", name: "web_search", input: { query: "luz" } }], stop_reason: "pause_turn" },
      { content: [{ type: "text", text: "Pronto." }], stop_reason: "end_turn" },
    ]);
    const { eventos, r } = await rodar(cliente);
    expect(eventos.every((e) => e.tipo !== "status")).toBe(true);
    expect(pedidos).toHaveLength(2);
    expect(r.texto).toBe("Pronto.");
  });

  it("recusa: mensagem respeitosa com CVV e nada guardado do turno", async () => {
    const { cliente } = clienteFalso([{ content: [], stop_reason: "refusal" }]);
    const { r } = await rodar(cliente);
    expect(r.recusou).toBe(true);
    expect(r.texto).toBe(RECUSA);
    expect(r.texto).toContain("188");
    expect(r.turno).toEqual([]);
  });
  it("não salva uma resposta vazia como se tivesse terminado", async () => {
    const { cliente } = clienteFalso([{ content: [], stop_reason: "end_turn" }]);
    await expect(rodar(cliente)).rejects.toThrow("resposta vazia");
  });

  it("não encerra silenciosamente quando esgota as chamadas de ferramentas", async () => {
    const { cliente } = clienteFalso(Array.from({ length: 8 }, () => ({ content: [], stop_reason: "pause_turn" })));
    await expect(rodar(cliente)).rejects.toThrow("limite de etapas");
  });

});
