import Anthropic from "@anthropic-ai/sdk";
import { describe, expect, it, vi } from "vitest";
import { executarBiblioteca, FERRAMENTA_BIBLIOTECA, type ResultadoFerramenta } from "./ferramentas";
import { ErroComTurno, RECUSA, responder, type Evento, type Ferramentas, type Resultado } from "./motor";

type Resposta = { content: unknown[]; stop_reason: string } | Error;

/** Cliente falso: cada chamada a stream() devolve a próxima resposta, emitindo os deltas de texto. */
function clienteFalso(respostas: Resposta[]) {
  const pedidos: { messages: unknown[]; tools: { name: string; eager_input_streaming?: boolean }[] }[] = [];
  const cliente = {
    beta: {
      messages: {
        stream(params: { messages: unknown[]; tools: { name: string }[] }) {
          pedidos.push(structuredClone(params));
          const r = respostas.shift()!;
          if (r instanceof Error) throw r;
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

const ACAO_CADERNO = { nome: "guardar_no_caderno", rotulo: "Guardado no seu caderno", href: "/selo/caderno" };

/** Ferramentas falsas: a Biblioteca de verdade e escritas que sempre dão certo. */
function ferramentasFalsas(): Ferramentas & { executar: ReturnType<typeof vi.fn> } {
  const executar = vi.fn(async (nome: string, input: unknown): Promise<ResultadoFerramenta> => {
    if (nome === "buscar_biblioteca") return executarBiblioteca(input);
    if (nome === "guardar_no_caderno") return { conteudo: JSON.stringify({ id: "p1" }), erro: false, acao: ACAO_CADERNO };
    if (nome === "anotar_carta_do_dia") return { conteudo: "Nota acrescentada à carta de hoje.", erro: false, acao: { nome, rotulo: "Anotado na carta de hoje", href: "/ritual/diario" } };
    return { conteudo: "Ferramenta desconhecida.", erro: true };
  });
  const escrita = (name: string) => ({ name, description: "x", input_schema: { type: "object" as const, properties: {} } });
  return { definicoes: [FERRAMENTA_BIBLIOTECA, escrita("guardar_no_caderno"), escrita("anotar_carta_do_dia")], executar };
}

const guardar = (id: string) => ({ type: "tool_use", id, name: "guardar_no_caderno", input: { texto: "uma nota" } });

async function rodar(cliente: Anthropic, ferramentas: Ferramentas = ferramentasFalsas()) {
  const g = responder({ cliente, sistemaFixo: "S", pessoal: "P", historico: [], pergunta: "o que é a vontade?", ferramentas });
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
    expect(eventos.filter((e) => e.tipo === "status").map((e) => e.t)).toEqual(["Procurando na Biblioteca"]);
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
    expect(eventos).toEqual([{ tipo: "status", t: "Vendo o que se sabe hoje" }, { tipo: "texto", t: "Pronto." }]);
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

  it("oferece web_search primeiro e depois as ferramentas injetadas", async () => {
    const { cliente, pedidos } = clienteFalso([{ content: [{ type: "text", text: "Oi." }], stop_reason: "end_turn" }]);
    const f = ferramentasFalsas();
    await rodar(cliente, f);
    expect(pedidos[0]!.tools.map((t) => t.name)).toEqual(["web_search", ...f.definicoes.map((d) => d.name)]);
  });

  it("uma escrita bem-sucedida gera o evento acao e entra em Resultado.acoes", async () => {
    const { cliente } = clienteFalso([
      { content: [guardar("t1")], stop_reason: "tool_use" },
      { content: [{ type: "text", text: "Guardei." }], stop_reason: "end_turn" },
    ]);
    const { eventos, r } = await rodar(cliente);
    expect(eventos).toContainEqual({ tipo: "acao", ...ACAO_CADERNO });
    expect(r.acoes).toEqual([ACAO_CADERNO]);
  });

  it("recusa a terceira escrita da mesma resposta com is_error", async () => {
    const { cliente } = clienteFalso([
      { content: [guardar("t1"), guardar("t2")], stop_reason: "tool_use" },
      { content: [{ type: "tool_use", id: "t3", name: "anotar_carta_do_dia", input: { texto: "mais" } }], stop_reason: "tool_use" },
      { content: [{ type: "text", text: "Feito." }], stop_reason: "end_turn" },
    ]);
    const f = ferramentasFalsas();
    const { r } = await rodar(cliente, f);
    expect(f.executar).toHaveBeenCalledTimes(2);
    expect(r.acoes).toHaveLength(2);
    // As duas chamadas paralelas voltam juntas numa só mensagem.
    expect((r.turno[1]!.content as unknown[]).length).toBe(2);
    const terceira = (r.turno[3]!.content as { tool_use_id: string; content: string; is_error: boolean }[])[0]!;
    expect(terceira).toMatchObject({ tool_use_id: "t3", content: "Limite de 2 registros por resposta.", is_error: true });
  });

  it("não executa ferramentas de uma resposta cortada em max_tokens", async () => {
    const { cliente } = clienteFalso([{ content: [{ type: "text", text: "Vou" }, guardar("t1")], stop_reason: "max_tokens" }]);
    const f = ferramentasFalsas();
    await expect(rodar(cliente, f)).rejects.toThrow();
    expect(f.executar).not.toHaveBeenCalled();
  });

  it("erro da API depois de uma escrita lança ErroComTurno com o turno parcial", async () => {
    const falha = new Error("caiu");
    const { cliente } = clienteFalso([{ content: [{ type: "text", text: "Guardando." }, guardar("t1")], stop_reason: "tool_use" }, falha]);
    const erro = await rodar(cliente).then(
      () => null,
      (e: unknown) => e,
    );
    expect(erro).toBeInstanceOf(ErroComTurno);
    const e = erro as ErroComTurno;
    expect(e.cause).toBe(falha);
    expect(e.acoes).toEqual([ACAO_CADERNO]);
    expect(e.turno.map((m) => m.role)).toEqual(["assistant", "user"]);
    expect((e.turno[1]!.content as { tool_use_id: string; is_error: boolean }[])[0]).toMatchObject({ tool_use_id: "t1", is_error: false });
  });

  it("turno parcial não termina com uma chamada de ferramenta sem resultado", async () => {
    const { cliente } = clienteFalso([
      { content: [guardar("t1")], stop_reason: "tool_use" },
      { content: [{ type: "text", text: "Mais" }, guardar("t2")], stop_reason: "max_tokens" },
    ]);
    const erro = await rodar(cliente).then(
      () => null,
      (e: unknown) => e,
    );
    expect(erro).toBeInstanceOf(ErroComTurno);
    expect((erro as ErroComTurno).turno.map((m) => m.role)).toEqual(["assistant", "user"]);
  });

  it("erro sem escrita continua sendo o erro original", async () => {
    const falha = new Error("caiu");
    const { cliente } = clienteFalso([falha]);
    await expect(rodar(cliente)).rejects.toBe(falha);
  });

  const recusa400 = () => new Anthropic.BadRequestError(400, { type: "error", error: { type: "invalid_request_error", message: "tools.1: schema inválido" } }, "tools.1: schema inválido", new Headers());

  it("400 no primeiro pedido com ferramentas novas: repete só com web_search e a Biblioteca e termina", async () => {
    const erro = vi.spyOn(console, "error").mockImplementation(() => {});
    const { cliente, pedidos } = clienteFalso([recusa400(), { content: [{ type: "text", text: "Resposta." }], stop_reason: "end_turn" }]);
    const { r } = await rodar(cliente);
    expect(pedidos).toHaveLength(2);
    expect(pedidos[0]!.tools.map((t) => t.name)).toEqual(["web_search", "buscar_biblioteca", "guardar_no_caderno", "anotar_carta_do_dia"]);
    expect(pedidos[1]!.tools.map((t) => t.name)).toEqual(["web_search", "buscar_biblioteca"]);
    // A Biblioteca volta como era antes do harness, sem eager_input_streaming.
    expect(pedidos[1]!.tools[1]).not.toHaveProperty("eager_input_streaming");
    expect(r.texto).toBe("Resposta.");
    expect(erro).toHaveBeenCalledWith("[oraculo] ferramentas novas recusadas pela API", expect.stringContaining("schema inválido"));
    erro.mockRestore();
  });

  it("depois do recuo, as voltas seguintes seguem só com as ferramentas básicas e despacham pela Biblioteca", async () => {
    const erro = vi.spyOn(console, "error").mockImplementation(() => {});
    const { cliente, pedidos } = clienteFalso([
      recusa400(),
      { content: [{ type: "tool_use", id: "t1", name: "buscar_biblioteca", input: { consulta: "vontade" } }], stop_reason: "tool_use" },
      { content: [{ type: "text", text: "A Lei." }], stop_reason: "end_turn" },
    ]);
    const f = ferramentasFalsas();
    const { r } = await rodar(cliente, f);
    expect(f.executar).toHaveBeenCalledWith("buscar_biblioteca", { consulta: "vontade" });
    expect(pedidos[2]!.tools.map((t) => t.name)).toEqual(["web_search", "buscar_biblioteca"]);
    expect(r.texto).toBe("A Lei.");
    erro.mockRestore();
  });

  it("um segundo 400 (já sem as ferramentas novas) propaga", async () => {
    const erro = vi.spyOn(console, "error").mockImplementation(() => {});
    const segundo = recusa400();
    const { cliente, pedidos } = clienteFalso([recusa400(), segundo]);
    await expect(rodar(cliente)).rejects.toBe(segundo);
    expect(pedidos).toHaveLength(2);
    erro.mockRestore();
  });

  it("400 sem ferramentas novas no pedido não repete", async () => {
    const primeiro = recusa400();
    const { cliente, pedidos } = clienteFalso([primeiro]);
    await expect(rodar(cliente, { definicoes: [FERRAMENTA_BIBLIOTECA], executar: vi.fn() })).rejects.toBe(primeiro);
    expect(pedidos).toHaveLength(1);
  });

  it("400 numa volta seguinte não repete", async () => {
    const depois = recusa400();
    const { cliente, pedidos } = clienteFalso([
      { content: [{ type: "tool_use", id: "t1", name: "buscar_biblioteca", input: { consulta: "vontade" } }], stop_reason: "tool_use" },
      depois,
    ]);
    await expect(rodar(cliente)).rejects.toBe(depois);
    expect(pedidos).toHaveLength(2);
  });

  it("outros erros da API no primeiro pedido não repetem", async () => {
    const falha = new Anthropic.InternalServerError(500, { type: "error" }, "caiu", new Headers());
    const { cliente, pedidos } = clienteFalso([falha]);
    await expect(rodar(cliente)).rejects.toBe(falha);
    expect(pedidos).toHaveLength(1);
  });

  it("recusa depois de uma escrita devolve o turno parcial para guardar", async () => {
    const { cliente } = clienteFalso([
      { content: [guardar("t1")], stop_reason: "tool_use" },
      { content: [], stop_reason: "refusal" },
    ]);
    const { r } = await rodar(cliente);
    expect(r.recusou).toBe(true);
    expect(r.texto).toBe(RECUSA);
    expect(r.acoes).toEqual([ACAO_CADERNO]);
    expect(r.turno.map((m) => m.role)).toEqual(["assistant", "user"]);
  });
});

describe("a pergunta que mantém a conversa aberta", () => {
  const rodarCom = async (texto: string, perguntar: () => Promise<{ texto: string; entrada: number; saida: number } | null>) => {
    const { cliente } = clienteFalso([{ content: [{ type: "text", text: texto }], stop_reason: "end_turn" }]);
    const g = responder({ cliente, sistemaFixo: "S", pessoal: "P", historico: [], pergunta: "p", ferramentas: ferramentasFalsas(), perguntar });
    let ao = "";
    for (;;) { const p = await g.next(); if (p.done) return { ao, r: p.value as Resultado }; if (p.value.tipo === "texto") ao += p.value.t; }
  };
  const q = () => vi.fn(async () => ({ texto: "O que você deixou na margem?", entrada: 3, saida: 2 }));

  it("sem pergunta no fim, escreve a que falta: na tela, no texto e no que fica guardado", async () => {
    const perguntar = q();
    const { ao, r } = await rodarCom("O rio passa.", perguntar);
    expect(perguntar).toHaveBeenCalledWith("p", "O rio passa.");
    expect(r.texto).toBe("O rio passa.\n\nO que você deixou na margem?");
    expect(ao).toBe(r.texto);
    expect(JSON.stringify(r.turno)).toContain("O que você deixou na margem?");
    expect([r.tokensEntrada, r.tokensSaida]).toEqual([13, 7]);
  });
  it("não força pergunta quando já há uma nem numa resposta de cuidado", async () => {
    for (const t of ["O rio passa. O que ficou?", "Fique comigo. O CVV atende no 188."]) {
      const perguntar = q();
      expect((await rodarCom(t, perguntar)).r.texto).toBe(t);
      expect(perguntar).not.toHaveBeenCalled();
    }
  });
  it("se a pergunta não sair, a resposta vale assim mesmo", async () => {
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    expect((await rodarCom("O rio passa.", async () => { throw new Error("x"); })).r.texto).toBe("O rio passa.");
    expect((await rodarCom("O rio passa.", async () => null)).r.texto).toBe("O rio passa.");
  });
  it("leva para a rota os links e o que foi lido; ferramenta que falhou não prova nada", async () => {
    const { cliente } = clienteFalso([
      { content: [{ type: "tool_use", id: "a", name: "buscar_estudos", input: {} }, { type: "tool_use", id: "b", name: "quebrada", input: {} }], stop_reason: "tool_use" },
      { content: [{ type: "text", text: "E então?" }], stop_reason: "end_turn" },
    ]);
    const executar = async (nome: string): Promise<ResultadoFerramenta> => (nome === "buscar_estudos" ? { conteudo: "lido", erro: false, links: ["https://doi.org/10.1/x"] } : { conteudo: "falhou", erro: true, links: ["https://ruim.org"] });
    const { r } = await rodar(cliente, { definicoes: [], executar });
    expect([r.links, r.lido]).toEqual([["https://doi.org/10.1/x"], ["lido"]]);
  });
});
