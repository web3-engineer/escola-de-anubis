import { expect, it, vi } from "vitest";
import { abrirNoEspelho } from "./espelho";

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Um espelho de mentira: manda cada parte depois de `ms`, e respeita o corte. */
const espelho = (partes: string[], ms: number, h: Record<string, string> = {}, status = 200) =>
  vi.fn(async (_: unknown, o?: RequestInit) => {
    let i = 0;
    return new Response(status === 200 ? new ReadableStream({
      start: (c) => o?.signal?.addEventListener("abort", () => c.error(o.signal!.reason)),
      async pull(c) { await espera(ms); if (o?.signal?.aborted) return; if (i < partes.length) c.enqueue(new TextEncoder().encode(partes[i++])); else c.close(); },
    }) : null, { status, headers: h });
  }) as unknown as typeof fetch;
const texto = (f: ReadableStream<Uint8Array<ArrayBuffer>>) => new Response(f).text();

it("um livro que demora mais que o limite chega inteiro, desde que não pare de vir", async () => {
  const guardar = vi.fn(async () => {});
  const r = await abrirNoEspelho("1", guardar, { buscar: espelho(["PK", "a", "b", "c", "d", "e"], 30, { "content-length": "7" }), silencio: 90 });
  expect(r!.tamanho).toBe(7);
  expect(await texto(r!.fluxo)).toBe("PKabcde");
  expect(guardar).toHaveBeenCalledWith(Buffer.from("PKabcde"));
});

it("se o espelho se cala, a espera acaba e nada é guardado", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const guardar = vi.fn(async () => {});
  await expect(abrirNoEspelho("1", guardar, { buscar: espelho(["PK"], 500), silencio: 40 })).rejects.toThrow();
  const meio = await abrirNoEspelho("1", guardar, { buscar: espelho(["PK", "a"], 5, { "content-length": "99" }), silencio: 200 });
  await expect(texto(meio!.fluxo)).rejects.toThrow();
  expect(guardar).not.toHaveBeenCalled();
});

it("sem versão que sirva, devolve null depois de tentar as duas", async () => {
  const nada = espelho([], 0, {}, 404), pagina = espelho(["<html>"], 0);
  expect(await abrirNoEspelho("1", async () => {}, { buscar: nada })).toBeNull();
  expect(nada).toHaveBeenCalledTimes(2);
  expect(await abrirNoEspelho("1", async () => {}, { buscar: pagina })).toBeNull();
});
