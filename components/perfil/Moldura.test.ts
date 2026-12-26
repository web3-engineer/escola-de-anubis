import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { Moldura } from "./Moldura";

it("mostra o ornamento para os perfis identificados", () => {
  const html = renderToStaticMarkup(createElement(Moldura, { ornamentada: true }, "foto"));
  expect(html).toContain('data-ornamentada="true"');
  expect(html).toContain("<svg");
});

it("mantém a foto sem os ornamentos nos demais perfis", () => {
  const html = renderToStaticMarkup(createElement(Moldura, { ornamentada: false }, "foto"));
  expect(html).toContain('data-ornamentada="false"');
  expect(html).toContain("foto");
  expect(html).not.toContain("<svg");
});
