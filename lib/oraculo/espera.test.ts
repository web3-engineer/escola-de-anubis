import { expect, it } from "vitest";
import { oQueComeca, oQueLeu } from "./espera";

it("diz em palavras simples o que ele vai fazer, e cala sobre o que não conhece", () => {
  expect(oQueComeca("buscar_sabedoria")).toBe("Ouvindo os antigos");
  expect(oQueComeca("web_search")).toBe("Vendo o que se sabe hoje");
  expect(oQueComeca("ferramenta_nova")).toBeNull();
});
it("depois de ler, dá o nome do que foi lido de verdade", () => {
  expect(oQueLeu("buscar_sabedoria", JSON.stringify({ passagens: [{ ref: "Textos das Pirâmides, § 1287" }, { ref: "Plutarco, Ísis e Osíris, 14" }] }))).toBe("Lendo Textos das Pirâmides, § 1287");
  expect(oQueLeu("buscar_estudos", JSON.stringify({ estudos: [{ titulo: "Sem data", ano: null }, { titulo: "Dogs", ano: 2015 }] }))).toBe("Lendo um estudo de 2015");
  expect(oQueLeu("buscar_estudos", JSON.stringify({ estudos: [{ titulo: "Sem data", ano: null }] }))).toBe("Lendo um estudo");
  expect(oQueLeu("abrir_biblioteca", JSON.stringify({ titulo: "Pesagem do Coração" }))).toBe("Lendo Pesagem do Coração");
});
it("nada encontrado, texto solto ou título longo demais não viram frase", () => {
  expect(oQueLeu("buscar_sabedoria", JSON.stringify({ achados: [], acervo: ["x"] }))).toBeNull();
  expect(oQueLeu("buscar_estudos", "Nenhum estudo encontrado.")).toBeNull();
  expect(oQueLeu("abrir_biblioteca", JSON.stringify({ titulo: "a".repeat(90) }))).toBeNull();
  expect(oQueLeu("ler_caderno", JSON.stringify({ paginas: [{ texto: "segredo" }] }))).toBeNull();
});
