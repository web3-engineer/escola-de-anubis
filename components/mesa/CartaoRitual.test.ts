import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";

const local = { fuso: "America/Sao_Paulo", hoje: "2026-12-25" };
vi.mock("./useDiaLocal", () => ({ useDiaLocal: () => local }));
const { CartaoRitual } = await import("./CartaoRitual");

const carta = { titulo: "A Torre, invertida", arte: "/arte/tarot/16.png", invertida: true };
const html = (ultima: Parameters<typeof CartaoRitual>[0]["ultima"]) => renderToStaticMarkup(createElement(CartaoRitual, { ultima }));
beforeEach(() => { vi.useFakeTimers({ now: new Date("2026-12-25T15:00:00Z") }); });

it("um toque só: o cartão inteiro abre a mesa, sem outro botão", () => {
  const h = html(null);
  expect(h).toContain("O baralho espera");
  expect(h.match(/<a /g)).toHaveLength(1);
  expect(h).toContain('href="/ritual?mesa=1"');
  expect(h).not.toContain("<button");
});

it("depois do ritual mostra a carta de hoje", () => {
  expect(html({ ...carta, dia: "2026-12-25", criadaEm: "2026-12-25T12:00:00Z" })).toContain("A Torre, invertida");
});

it("no descanso de 18 horas diz quando o baralho reabre", () => {
  const h = html({ ...carta, dia: "2026-12-24", criadaEm: "2026-12-25T01:00:00Z" });
  expect(h).toContain("O baralho reabre hoje às 16:00.");
  expect(h).not.toContain("A Torre");
});
