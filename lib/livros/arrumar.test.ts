import { expect, it } from "vitest";
import { arrumarLivro, contarPalavras } from "./arrumar";
import { idDaObra, obraDoLivro, rotuloAncora } from "./tipos";

const livro = (capitulos: { titulo: string; paragrafos: string[] }[], idioma = "pt") => ({ titulo: " Um  livro ", autor: "", idioma, capitulos });

it("limpa o texto, leva o título solto ao capítulo seguinte e tira o título repetido", () => {
  const l = arrumarLivro(livro([{ titulo: "Parte I", paragrafos: [" "] }, { titulo: "A queda", paragrafos: ["A  QUEDA", "sa\u00adbedoria\u0007  antiga"] }]));
  expect(l).toMatchObject({ titulo: "Um livro", capitulos: [{ titulo: "Parte I · A queda", paragrafos: ["sabedoria antiga"] }] });
  expect(arrumarLivro(l)).toEqual(l);
  expect(contarPalavras(l)).toBe(2);
});
it("capítulo enorme vira partes e parágrafo enorme vira trechos", () => {
  const l = arrumarLivro(livro([{ titulo: "Tudo", paragrafos: Array(80).fill("Uma frase comum. ".repeat(60)) }, { titulo: "", paragrafos: ["Ah. ".repeat(900)] }]));
  expect(l.capitulos.map((c) => c.titulo)).toEqual(["Tudo", "Tudo (2)", "Parte 3"]);
  expect(l.capitulos[2]!.paragrafos.length).toBeGreaterThan(1);
  expect(Math.max(...l.capitulos.flatMap((c) => c.paragrafos.map((p) => p.length)))).toBeLessThanOrEqual(1600);
});
it("sem língua no arquivo, as palavras dizem qual é", () => {
  expect(arrumarLivro(livro([{ titulo: "", paragrafos: ["The lips of wisdom are closed, and that is the law of the ear."] }], "")).idioma).toBe("en");
  expect(arrumarLivro(livro([{ titulo: "", paragrafos: ["Os lábios não se abrem, isso também é uma lei."] }], "")).idioma).toBe("pt");
  expect(arrumarLivro(livro([{ titulo: "", paragrafos: ["x"] }], "en-GB")).idioma).toBe("en");
});
it("livro sem texto ou grande demais é recusado", () => {
  expect(() => arrumarLivro(livro([{ titulo: "Capa", paragrafos: [] }]))).toThrow("Não achei texto");
  expect(() => arrumarLivro(livro([{ titulo: "", paragrafos: Array(6000).fill("palavra ".repeat(190)) }]))).toThrow("grande demais");
});
it("nomes de obra e de trecho", () => {
  const id = "11111111-1111-4111-8111-111111111111";
  expect(idDaObra(obraDoLivro(id))).toBe(id);
  expect([idDaObra("kybalion"), idDaObra("meu-x")]).toEqual([null, null]);
  expect([rotuloAncora("p3-12"), rotuloAncora("I-40")]).toEqual(["§ 12", "I:40"]);
});

it("de um arquivo do Projeto Gutenberg fica só a obra", () => {
  const l = arrumarLivro({
    titulo: "The Project Gutenberg eBook of Lendas do sul, by J. Simões Lopes Neto", autor: "", idioma: "pt",
    capitulos: [
      { titulo: "The Project Gutenberg eBook of Lendas do sul", paragrafos: ["This eBook is for the use of anyone.", "*** START OF THE PROJECT GUTENBERG EBOOK LENDAS DO SUL ***", "Era uma vez."] },
      { titulo: "A Mboitatá", paragrafos: ["Foi assim.", "*** END OF THE PROJECT GUTENBERG EBOOK LENDAS DO SUL ***", "Updated editions"] },
      { titulo: "License", paragrafos: ["Please read this."] },
    ],
  });
  expect([l.titulo, l.autor]).toEqual(["Lendas do sul", "J. Simões Lopes Neto"]);
  expect(l.capitulos).toEqual([{ titulo: "Início", paragrafos: ["Era uma vez."] }, { titulo: "A Mboitatá", paragrafos: ["Foi assim."] }]);
});
