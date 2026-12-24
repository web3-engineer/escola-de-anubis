import { describe, expect, it } from "vitest";
import { separarPergunta } from "./pergunta";

describe("a pergunta final, separada do corpo", () => {
  it("tira a última frase quando ela é a pergunta", () => {
    expect(separarPergunta("O rio passa.\n\nEle não leva a margem. **O que ficou em você?**")).toEqual({ corpo: "O rio passa.\n\nEle não leva a margem.", pergunta: "O que ficou em você?" });
    expect(separarPergunta("O rio passa.\n\nO que ficou?")).toEqual({ corpo: "O rio passa.", pergunta: "O que ficou?" });
  });
  it("mantém tudo junto quando não há pergunta, quando é cuidado ou quando ela traz um link", () => {
    for (const t of ["O rio passa.", "Ligue 188 agora. Quem pode ficar com você?", "Já leu [isto](https://a.com/b)?"]) expect(separarPergunta(t)).toEqual({ corpo: t, pergunta: null });
  });
  it("a pergunta sozinha não deixa corpo", () => {
    expect(separarPergunta("O que pesa hoje?")).toEqual({ corpo: "", pergunta: "O que pesa hoje?" });
  });
});
