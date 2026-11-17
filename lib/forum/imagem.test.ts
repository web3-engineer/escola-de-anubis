// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { dimensoes, reencodarSemExif } from "./imagem";

describe("dimensoes", () => {
  it("reduz o lado maior para 1600 mantendo a proporção; imagem pequena fica igual", () => {
    expect(dimensoes(4000, 3000)).toEqual({ largura: 1600, altura: 1200 });
    expect(dimensoes(3000, 4000)).toEqual({ largura: 1200, altura: 1600 });
    expect(dimensoes(800, 600)).toEqual({ largura: 800, altura: 600 });
  });
});

describe("reencodarSemExif", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("redesenha no canvas e devolve JPEG com o lado maior ≤ 1600 (sem os metadados do original)", async () => {
    const desenho = vi.fn();
    let tamanho = { w: 0, h: 0 };
    vi.stubGlobal("createImageBitmap", vi.fn(async () => ({ width: 4032, height: 3024, close: vi.fn() })));
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ drawImage: desenho } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(function (this: HTMLCanvasElement, cb, tipo) {
      tamanho = { w: this.width, h: this.height };
      cb(new Blob(["x"], { type: tipo }));
    });
    const original = new File(["exif+gps"], "foto.heic.jpg", { type: "image/jpeg" });
    const saida = await reencodarSemExif(original);
    expect(saida.type).toBe("image/jpeg");
    expect(Math.max(tamanho.w, tamanho.h)).toBeLessThanOrEqual(1600);
    expect(tamanho).toEqual({ w: 1600, h: 1200 });
    expect(desenho).toHaveBeenCalledOnce();
  });
});
