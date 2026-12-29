import { expect, it, vi } from "vitest";
import { andamento, pedirVoz, quantoFalta } from "./espera";

const falha = () => Promise.reject(new DOMException("demorou", "TimeoutError"));

it("trecho curto: um pedido só, e a falha aparece", async () => {
  const buscar = vi.fn(falha);
  await expect(pedirVoz("/api/voz/a/b", 250, buscar)).rejects.toThrow();
  expect(buscar).toHaveBeenCalledTimes(1);
});
it("com o servidor cheio, um parágrafo comum (700 letras, 0,22 s cada) ainda cabe na espera", async () => {
  const buscar = vi.fn(falha);
  await expect(pedirVoz("/api/voz/a/b", 700, buscar)).rejects.toThrow();
  expect(buscar.mock.calls.length * 60).toBeGreaterThanOrEqual(700 * 0.22);
});
it("trecho longo: o servidor continua lendo, e o pedido volta a esperar por ele", async () => {
  const buscar = vi.fn<(u: string, i: RequestInit) => Promise<Response>>().mockImplementationOnce(falha).mockResolvedValueOnce(new Response("mp3"));
  expect(await (await pedirVoz("/api/voz/a/b", 2600, buscar)).text()).toBe("mp3");
  expect(buscar).toHaveBeenCalledTimes(2);
});
it("a insistência tem fim, e uma recusa do servidor não se repete", async () => {
  const buscar = vi.fn(falha);
  await expect(pedirVoz("/api/voz/a/b", 50_000, buscar)).rejects.toThrow();
  expect(buscar).toHaveBeenCalledTimes(5);
  const recusa = vi.fn(async () => new Response("{}", { status: 429 }));
  expect((await pedirVoz("/api/voz/a/b", 50_000, recusa)).status).toBe(429);
  expect(recusa).toHaveBeenCalledTimes(1);
});

it("a barra anda sempre, chega a 85% na hora prevista e nunca diz que acabou antes da hora", () => {
  expect(andamento(0, 20_000)).toBe(0);
  expect(andamento(20_000, 20_000)).toBeCloseTo(0.85);
  const passos = [1, 5, 15, 25, 60, 300].map((s) => andamento(s * 1000, 20_000));
  expect([...passos].sort((a, b) => a - b)).toEqual(passos);
  expect(new Set(passos).size).toBe(passos.length);
  expect(passos.at(-1)!).toBeLessThan(1);
});
it("a barra diz quanto falta, em números redondos, e não inventa quando passou da hora", () => {
  expect(quantoFalta(0, 32_000)).toBe("cerca de 35 s");
  expect(quantoFalta(0, 70_000)).toBe("cerca de 1 min");
  expect(quantoFalta(0, 130_000)).toBe("cerca de 2 min");
  expect(quantoFalta(29_000, 32_000)).toBe("quase pronta");
  expect(quantoFalta(90_000, 32_000)).toBe("quase pronta");
});
