import { describe, expect, it } from "vitest";
import { juntarHifenizacao, paragrafos, romano, segmentar, tirarGutenberg } from "./limpar";

describe("limpeza do original", () => {
  it("tira cabeçalho e rodapé do Gutenberg", () => {
    const t = "The Project Gutenberg eBook of X\nlicença\n*** START OF THE PROJECT GUTENBERG EBOOK X ***\n\nTexto do livro.\n\n*** END OF THE PROJECT GUTENBERG EBOOK X ***\nmais licença";
    expect(tirarGutenberg(t)).toBe("Texto do livro.");
  });
  it("sem marcas do Gutenberg devolve igual", () => expect(tirarGutenberg("Só texto.")).toBe("Só texto."));
  it("junta palavra quebrada por hífen no fim da linha", () => expect(juntarHifenizacao("transmuta-\ntion of a-\nb")).toBe("transmutation of ab"));
  it("parágrafos: linha em branco separa, quebra simples junta, número de página solto some", () => {
    expect(paragrafos("Um dois\ntrês.\n\n  42  \n\nQuatro.")).toEqual(["Um dois três.", "Quatro."]);
  });
  it("romanos", () => expect([1, 4, 9, 14, 40].map(romano)).toEqual(["I", "IV", "IX", "XIV", "XL"]));
});

describe("segmentar", () => {
  it("capítulos ### viram âncoras I-1, II-1…", () => {
    const caps = segmentar("### Primeiro\n\nA.\n\nB.\n\n### Segundo\n\nC.");
    expect(caps).toEqual([
      { titulo: "Primeiro", secoes: [{ ancora: "I-1", original: "A." }, { ancora: "I-2", original: "B." }] },
      { titulo: "Segundo", secoes: [{ ancora: "II-1", original: "C." }] },
    ]);
  });
  it("prefixo explícito para obras com partes e notas do autor", () => {
    const caps = segmentar("### [2.III] Da Luz\n\nTexto.\n\n[nota 7] Uma nota.");
    expect(caps[0]).toEqual({ titulo: "Da Luz", secoes: [{ ancora: "2.III-1", original: "Texto." }, { ancora: "nota-7", original: "Uma nota." }] });
  });
});
