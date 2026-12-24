import type Anthropic from "@anthropic-ai/sdk";
import { describe, expect, it } from "vitest";
import { conferirFontes, escreverRascunho, limparTexto } from "./escrever";

type Resposta = { content: unknown[]; stop_reason: string; container?: { id: string } };
function clienteFalso(respostas: Resposta[]) {
  const pedidos: { messages: { role: string; content: unknown }[]; container?: string }[] = [];
  const cliente = { beta: { messages: { stream(p: (typeof pedidos)[number]) {
    pedidos.push(structuredClone(p));
    const r = respostas.shift()!;
    return { finalMessage: async () => ({ ...r, usage: { input_tokens: 10, output_tokens: 5 } }) };
  } } } } as unknown as Anthropic;
  return { cliente, pedidos };
}
const URL_REAL = "https://news.un.org/pt/story/2026/12/1";
const busca = { type: "web_search_tool_result", tool_use_id: "s1", content: [{ type: "web_search_result", url: URL_REAL, title: "ONU" }] };
const fonte = (url: string) => ({ titulo: "Uma notícia", veiculo: "ONU News", url });
const entrega = (texto: string, urls: string[]) => ({ type: "tool_use", id: "t1", name: "entregar_rascunho", input: { texto, fontes: urls.map(fonte) } });
const rodar = (respostas: Resposta[], anteriores: string[] = []) => {
  const f = clienteFalso(respostas);
  return { ...f, r: escreverRascunho({ cliente: f.cliente, agora: new Date("2026-12-24T12:00:00Z"), anteriores }) };
};

describe("A Testemunha escreve", () => {
  it("entrega o texto e só as fontes que a busca trouxe", async () => {
    const { r, pedidos } = rodar([{ content: [busca, entrega("O mundo pesa hoje.", [`${URL_REAL}#topo`, "https://inventado.com/x", URL_REAL])], stop_reason: "tool_use" }], ["Ontem contei isto."]);
    expect(await r).toEqual({ texto: "O mundo pesa hoje.", fontes: [fonte(URL_REAL)], tokensEntrada: 10, tokensSaida: 5 });
    expect(pedidos[0]!.messages[0]!.content).toContain("quinta-feira, 24 de dezembro de 2026");
    expect(pedidos[0]!.messages[0]!.content).toContain("Ontem contei isto.");
  });
  it("continua a pesquisa pausada no mesmo lugar e soma os gastos", async () => {
    const { r, pedidos } = rodar([{ content: [busca], stop_reason: "pause_turn", container: { id: "c1" } }, { content: [entrega("Texto.", [URL_REAL])], stop_reason: "tool_use" }]);
    expect((await r).tokensEntrada).toBe(20);
    expect(pedidos[1]!.container).toBe("c1");
    expect(pedidos[1]!.messages.map((m) => m.role)).toEqual(["user", "assistant"]);
  });
  it("fonte inventada volta para corrigir; se insistir, não há rascunho", async () => {
    const ruim = () => ({ content: [entrega("Texto.", ["https://inventado.com/x"])], stop_reason: "tool_use" });
    const bom = rodar([ruim(), { content: [busca, entrega("Texto.", [URL_REAL])], stop_reason: "tool_use" }]);
    expect((await bom.r).fontes).toHaveLength(1);
    expect(bom.pedidos[1]!.messages.at(-1)!.content).toMatchObject([{ type: "tool_result", tool_use_id: "t1", is_error: true }]);
    await expect(rodar([ruim(), ruim(), ruim(), ruim(), ruim()]).r).rejects.toThrow("não entregou");
  });
  it("esquecer de entregar ganha um lembrete", async () => {
    const { r, pedidos } = rodar([{ content: [busca, { type: "text", text: "Pronto." }], stop_reason: "end_turn" }, { content: [entrega("Texto.", [URL_REAL])], stop_reason: "tool_use" }]);
    expect((await r).texto).toBe("Texto.");
    expect(pedidos[1]!.messages.at(-1)!.content).toContain("entregar_rascunho");
  });
  it("sem notícia confiável, recusa ou corte: erro, nunca rascunho", async () => {
    await expect(rodar([{ content: [busca, entrega("", [])], stop_reason: "tool_use" }]).r).rejects.toThrow("não trouxe notícia");
    await expect(rodar([{ content: [], stop_reason: "refusal" }]).r).rejects.toThrow("preferiu");
    await expect(rodar([{ content: [entrega("Meio", [URL_REAL])], stop_reason: "max_tokens" }]).r).rejects.toThrow("cortado");
  });
});

it("a fonte precisa ter nome e endereço da web", () => {
  expect(conferirFontes([{ ...fonte(URL_REAL), veiculo: " " }, fonte("javascript:alert(1)"), fonte("nada")], [busca] as never)).toEqual([]);
});
it("o texto sai sem link nem marca", () => {
  expect(limparTexto("# Hoje\n**Dói** ver [isto](https://a.b) https://a.b/c\n\n\n\nFico.")).toBe("Hoje\nDói ver isto\n\nFico.");
});
