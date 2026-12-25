import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";

const local = { fuso: "America/Sao_Paulo", hoje: "2026-12-25" };
vi.mock("./useDiaLocal", () => ({ useDiaLocal: () => local }));
const { CartaoRitual } = await import("./CartaoRitual");

const carta = { titulo: "A Torre, invertida", arte: "/arte/tarot/16.png", invertida: true };
const html = (ultima: Parameters<typeof CartaoRitual>[0]["ultima"]) => renderToStaticMarkup(createElement(CartaoRitual, { ultima }));

it("um toque só: o cartão inteiro abre a mesa, sem outro botão", () => {
  const h = html(null);
  expect(h).toContain("O baralho espera");
  expect(h.match(/<a /g)).toHaveLength(1);
  expect(h).toContain('href="/ritual?mesa=1"');
  expect(h).not.toContain("<button");
});

it("depois do ritual mostra a carta de hoje, e o toque ainda abre a mesa", () => {
  const h = html({ ...carta, dia: "2026-12-25" });
  expect(h).toContain("A Torre, invertida");
  expect(h).toContain('href="/ritual?mesa=1"');
});

it("a carta de ontem à noite não segura o baralho: ele já espera", () => {
  const h = html({ ...carta, dia: "2026-12-24" });
  expect(h).toContain("O baralho espera");
  expect(h).not.toContain("A Torre");
  expect(h).not.toContain("reabre");
});
