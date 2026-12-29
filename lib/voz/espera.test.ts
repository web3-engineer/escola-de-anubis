import { expect, it, vi } from "vitest";
import { pedirVoz } from "./espera";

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
