import { describe, expect, it } from "vitest";
import { buscarBiblioteca } from "./buscar";
import { conferirObra } from "./conferir";
import { lerTexto, lerVerbete, listarObras, listarVerbetes } from "./carregar";
import { TRADICOES } from "./tradicoes";

/** Testes sobre o conteúdo real em content/biblioteca (não fixtures). */
describe("conteúdo da Biblioteca", () => {
  it("cobre as dez tradições e todo verbete tem fonte", () => {
    const v = listarVerbetes();
    for (const t of TRADICOES) expect(v.some((x) => x.tradicao === t.slug), t.slug).toBe(true);
    for (const x of v) expect(lerVerbete(x.slug)!.fontes.length, x.slug).toBeGreaterThan(0);
  });

  it("'vontade' traz a Verdadeira Vontade; o original de I:40 aponta para a âncora", () => {
    expect(buscarBiblioteca("vontade")[0]?.slug).toBe("verdadeira-vontade");
    expect(buscarBiblioteca("do what thou wilt")[0]?.href).toBe("/biblioteca/textos/liber-al/1#I-40");
    expect(buscarBiblioteca("hermes trismegisto")[0]?.titulo).toBe("Hermes Trismegisto");
  });

  it("Liber AL completo: 66 + 79 + 75 versículos, o colofão e o Comentário", () => {
    const t = lerTexto("liber-al")!;
    const por = (n: number) => t.capitulos.find((c) => c.n === n)!.secoes;
    expect(por(1)).toHaveLength(66);
    expect(por(2)).toHaveLength(79);
    expect(por(3)).toHaveLength(76);
    expect(por(3).at(-1)!.ancora).toBe("III-fim");
    expect(por(4).map((x) => x.ancora)).toEqual(["C-1", "C-2", "C-3", "C-4", "C-5", "C-6", "C-7", "C-8"]);
  });

  it("Caibalion tem a Introdução e os 15 capítulos; Sefer Yetzirah tem 6 capítulos e o apêndice", () => {
    expect(lerTexto("kybalion")!.capitulos.map((c) => c.secoes[0]!.ancora.split("-")[0])).toEqual(["Intro", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV"]);
    expect(lerTexto("sefer-yetzirah")!.capitulos.map((c) => c.secoes[0]!.ancora.split("-")[0])).toEqual(["1", "2", "3", "4", "5", "6", "A"]);
  });

  it("toda obra passa no conferente das traduções", () => {
    for (const o of listarObras()) expect(conferirObra(lerTexto(o.obra)!), o.obra).toEqual([]);
  });

  it("acha o livro pelo título, apontando para a ficha", () => {
    const r = buscarBiblioteca("caibalion").find((x) => x.tipo === "livro");
    expect(r).toMatchObject({ tipo: "livro", slug: "kybalion", href: "/biblioteca/textos/kybalion" });
  });
});
