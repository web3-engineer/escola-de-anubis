import { describe, expect, it } from "vitest";
import { wordlist } from "@scure/bip39/wordlists/portuguese.js";
import { PALAVRAS_FRASE, fraseValida, gerarFrase, hashFrase, normalizarFrase } from "./frase";

describe("lista", () => {
  it("tem 2048 palavras únicas, sem acento, com prefixos de 4 letras únicos", () => {
    expect(wordlist).toHaveLength(2048);
    expect(new Set(wordlist).size).toBe(2048);
    expect(new Set(wordlist.map((p) => p.slice(0, 4))).size).toBe(2048);
    expect(wordlist.every((p) => normalizarFrase(p) === p)).toBe(true);
  });
});

describe("gerarFrase", () => {
  it("tem 6 palavras da lista e 200 frases são distintas", () => {
    expect(PALAVRAS_FRASE).toBe(6);
    const frases = new Set<string>();
    for (let i = 0; i < 200; i++) {
      const f = gerarFrase();
      const palavras = f.split(" ");
      expect(palavras).toHaveLength(6);
      expect(palavras.every((p) => wordlist.includes(p))).toBe(true);
      frases.add(f);
    }
    expect(frases.size).toBe(200);
  });
});

describe("normalizarFrase", () => {
  it("minúsculas, espaços e quebras colapsados", () => {
    expect(normalizarFrase("  ABACATE\nABAIXO   abalar ")).toBe("abacate abaixo abalar");
  });
  it("tira acentos", () => {
    expect(normalizarFrase("Ábacate")).toBe("abacate");
  });
  it("expande prefixo de 4 letras", () => {
    const longa = wordlist.find((p) => p.length > 4)!;
    expect(normalizarFrase(longa.slice(0, 4))).toBe(longa);
  });
  it("números e pontuação de quem numerou a frase viram espaço", () => {
    expect(normalizarFrase("1. Abacate, 2) abaixo; 3-abalar\n4.abater 5) abelha... 6) abismo!")).toBe("abacate abaixo abalar abater abelha abismo");
    expect(fraseValida(normalizarFrase("1. Abacate, 2) abaixo; 3-abalar\n4.abater 5) abelha... 6) abismo!"))).toBe(true);
  });
  it("caracteres invisíveis (espaço de largura zero, BOM) somem sem partir a palavra", () => {
    expect(normalizarFrase("\uFEFFaba\u200Bcate abaixo\u200B")).toBe("abacate abaixo");
  });
  it("não expande palavra que não bate com nenhum prefixo", () => {
    expect(normalizarFrase("zzzzzz")).toBe("zzzzzz");
  });
});

describe("fraseValida", () => {
  it("aceita 6 palavras da lista", () => {
    expect(fraseValida(gerarFrase())).toBe(true);
  });
  it("rejeita 5, 7 e palavra fora da lista", () => {
    const seis = wordlist.slice(0, 6);
    expect(fraseValida(seis.slice(0, 5).join(" "))).toBe(false);
    expect(fraseValida([...seis, wordlist[6]].join(" "))).toBe(false);
    expect(fraseValida([...seis.slice(0, 5), "zzzzzz"].join(" "))).toBe(false);
  });
});

describe("hashFrase", () => {
  it("sha256 hex conhecido", async () => {
    expect(await hashFrase("a b")).toBe("c8687a08aa5d6ed2044328fa6a697ab8e96dc34291e8c2034ae8c38e6fcc6d65");
  });
  it("frases que normalizam igual têm o mesmo hash", async () => {
    expect(await hashFrase(normalizarFrase(" ABACATE  abaixo\n"))).toBe(await hashFrase(normalizarFrase("abacate abaixo")));
  });
});
