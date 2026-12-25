import { describe, expect, it, vi } from "vitest";
import manifest from "@/app/manifest";
import { girarComoOAparelho, type Tela } from "./girar";

const tela = (width: number, height: number, trava = vi.fn(async () => {})): Tela & { trava: typeof trava } => ({ width, height, orientation: { lock: trava }, trava });

describe("o app gira no tablet", () => {
  it("o cadastro do app não prende a tela em pé", () => {
    expect(manifest().orientation).toBeUndefined();
  });
  it.each([[800, 1280], [1280, 800], [768, 1024], [600, 960]])("tablet de %i por %i: solta a tela, mesmo em quem instalou quando ela era presa", (w, h) => {
    const t = tela(w, h);
    girarComoOAparelho(t, true);
    expect(t.trava).toHaveBeenCalledWith("any");
  });
  it("celular continua em pé", () => {
    const t = tela(390, 844);
    girarComoOAparelho(t, true);
    expect(t.trava).toHaveBeenCalledWith("portrait");
  });
  it("no navegador não mexe em nada", () => {
    const t = tela(800, 1280);
    girarComoOAparelho(t, false);
    expect(t.trava).not.toHaveBeenCalled();
  });
  it("aparelho que não deixa, ou não sabe, não derruba a página", async () => {
    expect(() => girarComoOAparelho({ width: 800, height: 1280 }, true)).not.toThrow();
    expect(() => girarComoOAparelho({ width: 800, height: 1280, orientation: {} }, true)).not.toThrow();
    girarComoOAparelho(tela(800, 1280, vi.fn(async () => { throw new Error("não suportado"); })), true);
    await new Promise((r) => setTimeout(r));
  });
});
