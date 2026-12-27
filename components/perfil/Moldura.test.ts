import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { Moldura } from "./Moldura";

it("mostra o ornamento para os perfis identificados", () => {
  const html = renderToStaticMarkup(createElement(Moldura, { ornamentada: true } as Parameters<typeof Moldura>[0], "foto"));
  expect(html).toContain('data-ornamentada="true"');
  expect(html).toContain("<svg");
});

it("mantém a foto sem os ornamentos nos demais perfis", () => {
  const html = renderToStaticMarkup(createElement(Moldura, { ornamentada: false } as Parameters<typeof Moldura>[0], "foto"));
  expect(html).toContain('data-ornamentada="false"');
  expect(html).toContain("foto");
  expect(html).not.toContain("<svg");
});
