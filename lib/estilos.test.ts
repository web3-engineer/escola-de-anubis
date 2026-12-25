import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

it("duas partes do site não dividem o mesmo nome de estilo", () => {
  // O livro que se abre já usou o nome da primeira tela da página inicial, e ela ficou presa por cima do resto.
  const nomes = [...readFileSync("app/globals.css", "utf8").matchAll(/^(\.[\w-]+) \{/gm)].map((m) => m[1]!);
  expect(nomes.length).toBeGreaterThan(200);
  expect(nomes.filter((n, i) => nomes.indexOf(n) !== i)).toEqual([]);
});
