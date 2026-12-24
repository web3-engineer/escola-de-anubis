import { expect, it } from "vitest";
import { fontesDoTexto } from "./fontes";

const V = { "pesagem-do-coracao": "Pesagem do Coração" };

it("junta o que foi citado, na ordem, uma vez cada", () => {
  const texto = "Como diz [Ptahhotep](https://www.gutenberg.org/ebooks/30508), e [de novo](https://www.gutenberg.org/ebooks/30508). Veja [[pesagem-do-coracao]] e [o versículo](/biblioteca/livro/x#v1). A [Balança](/balanca) espera.";
  expect(fontesDoTexto(texto, ["https://www.gutenberg.org/ebooks/30508"], V)).toEqual([
    { rotulo: "Ptahhotep", lugar: "gutenberg.org", href: "https://www.gutenberg.org/ebooks/30508", fora: true },
    { rotulo: "Pesagem do Coração", lugar: "Biblioteca da Escola", href: "/biblioteca/v/pesagem-do-coracao", fora: false },
    { rotulo: "o versículo", lugar: "Biblioteca da Escola", href: "/biblioteca/livro/x#v1", fora: false },
  ]);
});
it("endereço que não veio da busca e verbete que não existe ficam de fora", () => {
  expect(fontesDoTexto("[x](https://inventado.com) e [[nada]]", [], V)).toEqual([]);
});
