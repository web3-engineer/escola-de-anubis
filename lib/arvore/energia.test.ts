import { describe, expect, it } from "vitest";
import { CAMINHOS, sefirotAcesas } from "./arvore";
import { enquadrar, lugar, moverFaisca, passoDaSubida, semearFaiscas, sentido } from "./energia";

const caminho = (n: number) => CAMINHOS.find((c) => c.n === n)!;

describe("energia da Árvore", () => {
  it("só corre em caminho aceso, e mais nos da pessoa", () => {
    expect(semearFaiscas(sefirotAcesas(1), [])).toEqual([]);
    const f = semearFaiscas(sefirotAcesas(3), [31]);
    expect(new Set(f.map((x) => x.caminho.n))).toEqual(new Set([30, 31, 32]));
    expect(f.filter((x) => x.caminho.n === 31).length).toBeGreaterThan(f.filter((x) => x.caminho.n === 32).length);
  });
  it("sobe para a Coroa sem foco e corre para a esfera escolhida com ele", () => {
    const tav = caminho(32); // Yesod (9) em cima, Malkhut (10) embaixo
    expect(sentido(tav, null)).toBe(-1);
    expect(sentido(tav, 9)).toBe(-1);
    expect(sentido(tav, 10)).toBe(1);
  });
  it("a faísca nunca sai do caminho, em qualquer sentido", () => {
    const f = semearFaiscas(sefirotAcesas(7), [29]);
    for (let i = 0; i < 600; i++) for (const x of f) moverFaisca(x, 0.05, i < 300 ? null : 6);
    for (const x of f) {
      expect(x.t).toBeGreaterThanOrEqual(0);
      expect(x.t).toBeLessThanOrEqual(1);
      const l = lugar(x);
      expect(l.x).toBeGreaterThan(50);
      expect(l.x).toBeLessThan(250);
      expect(Number.isFinite(l.y)).toBe(true);
    }
  });
  it("a câmera mostra a Árvore toda ou chega perto da esfera", () => {
    const longe = enquadrar(390, 620, null);
    expect(300 * longe.z).toBeLessThanOrEqual(390);
    expect(572 * longe.z).toBeLessThanOrEqual(620);
    const perto = enquadrar(390, 320, 9);
    expect(perto.x).toBe(150);
    expect(perto.z).toBeGreaterThan(enquadrar(390, 320, null).z * 2);
  });
  it("a subida inteira nunca passa de 3,6 segundos", () => {
    for (let n = 1; n <= 10; n++) expect(passoDaSubida(n) * n).toBeLessThanOrEqual(3.6001);
  });
});
