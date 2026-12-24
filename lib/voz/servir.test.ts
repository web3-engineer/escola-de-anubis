import { expect, it, vi } from "vitest";
import { chaveVoz } from "./chave";
import type { Motor } from "./motor";
import { servirVoz, type DepVoz, type Reserva } from "./servir";

const FRASE = "Ísis ensinou a Hórus os mistérios do céu.";
const fala = () => ({ pcm: new Int16Array(2400), taxa: 24000, canais: 1 as const });
const motor = (falar: Motor["falar"], m: Partial<Motor> = {}): Motor => ({ nome: "teste:", fiel: true, fala: () => true, falar, ...m });

function falso(texto: string, motores: Motor[], { idioma = "pt", reserva = "ok" as Reserva } = {}) {
  const disco = new Map<string, Uint8Array>();
  const reservar = vi.fn(async () => reserva);
  const dep: DepVoz = {
    lerTrecho: async (o, a) => (o === "livro" && a === "I-1" ? { texto, idioma } : null),
    motores,
    reservar,
    audios: { ler: async (k) => disco.get(k) ?? null, guardar: async (k, b) => void disco.set(k, b) },
  };
  return { dep, disco, reservar };
}
const pedir = (dep: DepVoz, voz: "anubis" | "toth" | "isis" = "toth", ancora = "I-1") => servirVoz({ obra: "livro", ancora, userId: "u1", voz }, dep);

it("trecho que não existe é 404; sem nada a falar, vazio", async () => {
  const falar = vi.fn(async () => fala());
  expect(await pedir(falso(FRASE, [motor(falar)]).dep, "toth", "Z-9")).toMatchObject({ tipo: "erro", status: 404 });
  expect(await pedir(falso("[hieróglifo]", [motor(falar)]).dep)).toEqual({ tipo: "vazio" });
  expect(await pedir(falso("* * *", [motor(falar)]).dep)).toEqual({ tipo: "vazio" });
  expect(falar).not.toHaveBeenCalled();
});
it("fala uma vez, guarda e depois só lê do disco, sem gastar a cota", async () => {
  const falar = vi.fn(async () => fala());
  const f = falso(FRASE, [motor(falar)]);
  expect((await pedir(f.dep)).tipo).toBe("audio");
  expect((await pedir(f.dep)).tipo).toBe("audio");
  expect(falar).toHaveBeenCalledExactlyOnceWith(FRASE, "toth", "pt");
  expect(f.reservar).toHaveBeenCalledOnce();
  expect([...f.disco.keys()]).toEqual([chaveVoz("livro", "I-1", FRASE, "toth")]);
  await pedir(f.dep, "isis");
  expect(f.disco.size).toBe(2);
});
it("dois pedidos juntos esperam a mesma fala", async () => {
  const falar = vi.fn(async () => { await new Promise((r) => setTimeout(r, 20)); return fala(); });
  const f = falso(FRASE, [motor(falar)]);
  await Promise.all([pedir(f.dep), pedir(f.dep)]);
  expect(falar).toHaveBeenCalledOnce();
});
it("livro em outra língua vai para a voz que fala todas", async () => {
  const falar = vi.fn(async () => fala());
  await pedir(falso("The lips of wisdom are closed.", [motor(falar)], { idioma: "en" }).dep, "isis");
  expect(falar).toHaveBeenCalledWith("The lips of wisdom are closed.", "maat", "en");
});
it("se o motor da Escola cai, a reserva lê, mas não fica guardada no lugar", async () => {
  const erro = vi.spyOn(console, "error").mockImplementation(() => {});
  const f = falso(FRASE, [motor(async () => { throw new Error("motor_http_500"); }), motor(async () => fala(), { fiel: false })]);
  expect((await pedir(f.dep)).tipo).toBe("audio");
  expect(f.disco.size).toBe(0);
  expect(erro).toHaveBeenCalledWith("[voz]", "teste:", "motor_http_500");
  erro.mockRestore();
});
it("sem motor ou com a cota cheia, a voz do aparelho assume", async () => {
  expect(await pedir(falso(FRASE, []).dep)).toMatchObject({ status: 503, usarVozSimples: true });
  expect(await pedir(falso(FRASE, [motor(async () => fala())], { reserva: "dia" }).dep)).toMatchObject({ status: 429, usarVozSimples: true });
});
it("texto longo vai em pedaços, um de cada vez", async () => {
  let juntos = 0, pico = 0;
  const falar = vi.fn(async () => { pico = Math.max(pico, ++juntos); await new Promise((r) => setTimeout(r, 1)); juntos--; return fala(); });
  await pedir(falso(`${FRASE} `.repeat(60), [motor(falar)]).dep);
  expect(falar.mock.calls.length).toBeGreaterThan(2);
  expect(pico).toBe(1);
});
