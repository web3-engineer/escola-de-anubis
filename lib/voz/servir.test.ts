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
const pedir = (dep: DepVoz, voz: "duat" | "toth" | "isis" = "toth", ancora = "I-1") => servirVoz({ obra: "livro", ancora, userId: "u1", voz }, dep);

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
it("voltar a esperar por uma fala em andamento não gasta a cota de novo", async () => {
  let soltar = () => {};
  const falar = vi.fn(async () => { await new Promise<void>((r) => { soltar = r; }); return fala(); });
  const f = falso(FRASE, [motor(falar)]);
  const primeiro = pedir(f.dep);
  await vi.waitFor(() => expect(falar).toHaveBeenCalledOnce());
  const outros = [pedir(f.dep), pedir(f.dep)];
  await new Promise((r) => setTimeout(r, 20));
  soltar();
  expect((await Promise.all([primeiro, ...outros])).map((r) => r.tipo)).toEqual(["audio", "audio", "audio"]);
  expect(falar).toHaveBeenCalledOnce();
  expect(f.reservar).toHaveBeenCalledOnce();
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
it("Anúbis Duat: o motor recebe uma frase por linha, e as caudas se sobrepõem na emenda", async () => {
  const seg = (n: number) => ({ pcm: new Int16Array(2 * 48000 * n), taxa: 48000, canais: 2 as const });
  const falar = vi.fn(async () => seg(10 + 2.6));
  const f = falso(`${`${FRASE} `.repeat(2)}\n\n${`${FRASE} `.repeat(14)}`, [motor(falar)]);
  const r = await pedir(f.dep, "duat");
  const ditos = (falar.mock.calls as unknown as string[][]).map((c) => c[0]!);
  expect(ditos.length).toBeGreaterThan(1);
  expect(ditos[0]!.startsWith(`${FRASE}\n${FRASE}\n\n${FRASE}`)).toBe(true);
  // 128 kbps: 16.000 bytes por segundo. Sem a sobreposição, cada emenda deixaria um vão de 2,6 s.
  const esperado = 10 * ditos.length + 0.75 * (ditos.length - 1) + 1.3;
  expect(r.tipo === "audio" && r.mp3.length / 16000).toBeCloseTo(esperado, 0);
  expect(f.disco.size).toBe(1);
});
it("Anúbis Duat com o motor da Escola fora: a voz de reserva não tem cauda, e nada da fala é cortado", async () => {
  const erro = vi.spyOn(console, "error").mockImplementation(() => {});
  const reserva = vi.fn(async () => ({ pcm: new Int16Array(24000 * 5), taxa: 24000, canais: 1 as const }));
  const f = falso(FRASE, [motor(async () => { throw new Error("motor_http_500"); }), motor(reserva, { fiel: false })]);
  const r = await pedir(f.dep, "duat");
  expect(reserva).toHaveBeenCalledExactlyOnceWith(FRASE, "duat", "pt");
  expect(r.tipo === "audio" && r.mp3.length / 6000).toBeGreaterThan(4.9);
  erro.mockRestore();
});
