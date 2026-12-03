import type Anthropic from "@anthropic-ai/sdk";
import { describe, expect, it } from "vitest";
import { selosDoTurno } from "./selos";

type Msg = Anthropic.Beta.BetaMessageParam;

const turno = (isError: boolean): Msg[] => [
  {
    role: "assistant",
    content: [
      { type: "text", text: "Vou guardar." },
      { type: "tool_use", id: "t1", name: "guardar_no_caderno", input: { texto: "nota" } },
      { type: "tool_use", id: "t2", name: "ler_balanca", input: { dias: null } },
    ],
  },
  {
    role: "user",
    content: [
      { type: "tool_result", tool_use_id: "t1", content: '{"id":"p1"}', is_error: isError },
      { type: "tool_result", tool_use_id: "t2", content: "{}", is_error: false },
    ],
  },
  { role: "assistant", content: [{ type: "text", text: "Guardado." }] },
];

describe("selos do turno", () => {
  it("reconstrói o selo de uma escrita bem-sucedida", () => {
    expect(selosDoTurno(turno(false))).toEqual([{ rotulo: "Guardado no seu caderno", href: "/selo/caderno" }]);
  });

  it("ignora escritas com erro e ferramentas de leitura", () => {
    expect(selosDoTurno(turno(true))).toEqual([]);
  });

  it("anotar_carta_do_dia leva ao diário; escrita sem resultado não conta", () => {
    const t: Msg[] = [
      {
        role: "assistant",
        content: [
          { type: "tool_use", id: "a", name: "anotar_carta_do_dia", input: { texto: "x" } },
          { type: "tool_use", id: "b", name: "guardar_no_caderno", input: { texto: "y" } },
        ],
      },
      { role: "user", content: [{ type: "tool_result", tool_use_id: "a", content: "ok" }] },
    ];
    expect(selosDoTurno(t)).toEqual([{ rotulo: "Anotado na carta de hoje", href: "/ritual/diario" }]);
  });

  it("aceita conteúdo que não é um turno", () => {
    expect(selosDoTurno(null as unknown as Msg[])).toEqual([]);
    expect(selosDoTurno([{ role: "user", content: "oi" }])).toEqual([]);
  });
});
