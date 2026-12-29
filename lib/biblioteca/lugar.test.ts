import { expect, it } from "vitest";
import { faixaDoCapitulo, livroDoLink, lugarDeLeitura, parteLida } from "./lugar";

it("o link da ficha abre na página: onde parou, ou a primeira", () => {
  expect(lugarDeLeitura("/biblioteca/textos/kybalion", null)).toBe("/biblioteca/textos/kybalion/1");
  expect(lugarDeLeitura("/biblioteca/textos/kybalion", { cap: 3, ancora: "III-12" })).toBe("/biblioteca/textos/kybalion/3#III-12");
  expect(lugarDeLeitura("/biblioteca/textos/kybalion", { cap: 0, ancora: "x" })).toBe("/biblioteca/textos/kybalion/1");
});
it("os outros links ficam como estão", () => {
  for (const h of ["/biblioteca/textos/kybalion/2", "/biblioteca/v/ankh", "/ritual", "/biblioteca/textos/sefer-yetzirah#5-1"]) {
    expect(lugarDeLeitura(h, { cap: 3, ancora: "a" })).toBe(h);
    expect(livroDoLink(h)).toBeNull();
  }
});

const cap = (...textos: string[]) => ({ secoes: textos.map((traducao, i) => ({ ancora: `a-${i + 1}`, traducao })) });
it("quanto do livro já foi, pelo tamanho do texto, e não pelo número de capítulos", () => {
  const livro = [cap("x".repeat(100)), cap("x".repeat(200), "x".repeat(100)), cap("x".repeat(600))];
  expect(faixaDoCapitulo(livro, 1)).toEqual({ de: 0, ate: 0.1 });
  expect(faixaDoCapitulo(livro, 2)).toEqual({ de: 0.1, ate: 0.4 });
  expect(faixaDoCapitulo(livro, 3)).toEqual({ de: 0.4, ate: 1 });
  const faixa = faixaDoCapitulo(livro, 2);
  expect(parteLida(faixa, livro[1]!.secoes, "a-1")).toBeCloseTo(0.1);
  expect(parteLida(faixa, livro[1]!.secoes, "a-2")).toBeCloseTo(0.3);
});
it("um livro vazio ou um trecho desconhecido não quebram a conta", () => {
  expect(faixaDoCapitulo([], 1)).toEqual({ de: 0, ate: 0 });
  expect(parteLida({ de: 0.2, ate: 0.5 }, cap("a", "b").secoes, "z-9")).toBe(0.2);
});
