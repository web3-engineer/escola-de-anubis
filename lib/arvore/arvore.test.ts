import { describe, expect, it } from "vitest";
import { SIGNOS } from "@/lib/astro/tipos";
import { lerMes, lerSefira } from "@/lib/conteudo/arvore";
import { ACENDE_NA_PORTA, caminhoAceso, caminhoDoSigno, CAMINHOS, SEFIROT, sefirotAcesas } from "./arvore";

describe("a Árvore", () => {
  it("tem 10 sefirot e 22 caminhos, um por letra, um por arcano, um por signo", () => {
    expect(SEFIROT.map((s) => s.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(CAMINHOS.map((c) => c.letra).join("")).toBe("אבגדהוזחטיכלמנסעפצקרשת");
    expect(new Set(CAMINHOS.map((c) => c.arcano)).size).toBe(22);
    expect(new Set(CAMINHOS.map((c) => `${c.de}-${c.para}`)).size).toBe(22);
    expect(SIGNOS.map((s) => caminhoDoSigno(s).letra).join("")).toBe("הוזחטילנסעצק");
  });
  it("as sete portas acendem cada esfera uma vez, de Malkhut a Keter", () => {
    const ordem = [1, 2, 3, 4, 5, 6, 7].flatMap((p) => ACENDE_NA_PORTA[p]!);
    expect(ordem).toEqual([10, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
    expect(sefirotAcesas(1)).toEqual([10]);
    expect(sefirotAcesas(7)).toEqual(ordem);
  });
  it("um caminho só acende com as duas pontas; na 1ª porta nenhum, na 7ª todos", () => {
    const acesos = (p: number) => CAMINHOS.filter((c) => caminhoAceso(c, sefirotAcesas(p))).map((c) => c.n);
    expect(acesos(1)).toEqual([]);
    expect(acesos(2)).toEqual([32]);
    expect(acesos(3)).toEqual([30, 31, 32]);
    expect(acesos(7)).toHaveLength(22);
  });
  it("toda esfera e todo mês têm leitura", () => {
    for (const s of SEFIROT) {
      expect(lerSefira(s.slug)?.texto.length, s.slug).toBeGreaterThan(120);
      expect(lerSefira(s.slug)?.pratica, s.slug).toBeTruthy();
    }
    const meses = SIGNOS.map((s) => lerMes(s) ?? "");
    expect(new Set(meses).size).toBe(12);
    expect(meses.every((m) => m.length > 80 && !m.includes("##"))).toBe(true);
  });
});
