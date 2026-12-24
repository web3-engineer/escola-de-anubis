import { afterEach, expect, it, vi } from "vitest";
import { lerWav, motoresDeVoz } from "./motor";

/** WAV mínimo, com um bloco extra antes do som, como alguns motores gravam. */
function wav(amostras: number[], taxa: number, canais = 1) {
  const extra = Buffer.from("LIST\x04\x00\x00\x00abcd", "latin1");
  const fmt = Buffer.alloc(24);
  fmt.write("fmt ", 0, "latin1");
  fmt.writeUInt32LE(16, 4);
  fmt.writeUInt16LE(1, 8);
  fmt.writeUInt16LE(canais, 10);
  fmt.writeUInt32LE(taxa, 12);
  fmt.writeUInt16LE(16, 22);
  const dados = Buffer.alloc(8 + amostras.length * 2);
  dados.write("data", 0, "latin1");
  dados.writeUInt32LE(amostras.length * 2, 4);
  amostras.forEach((a, i) => dados.writeInt16LE(a, 8 + i * 2));
  const topo = Buffer.alloc(12);
  topo.write("RIFF", 0, "latin1");
  topo.write("WAVE", 8, "latin1");
  return Buffer.concat([topo, fmt, extra, dados]);
}
afterEach(() => vi.unstubAllGlobals());

it("lê o som e a taxa do WAV, pulando os blocos que não interessam", () => {
  const r = lerWav(wav([1, -2, 300], 22050));
  expect(r.taxa).toBe(22050);
  expect([...r.pcm]).toEqual([1, -2, 300]);
});
it("lê o estéreo da voz com sala, sem partir um par ao meio", () => {
  const r = lerWav(wav([1, -1, 2, -2, 9], 48000, 2));
  expect([r.canais, r.taxa, [...r.pcm]]).toEqual([2, 48000, [1, -1, 2, -2]]);
});
it("recusa o que não é WAV de 16 bits", () => {
  expect(() => lerWav(Buffer.from("nada disso aqui serve"))).toThrow("motor_sem_audio");
  expect(() => lerWav(wav([1, 2, 3], 22050, 3))).toThrow("motor_sem_audio");
});
it("a voz da Escola vem primeiro, e a de reserva só fala português", async () => {
  expect(motoresDeVoz({})).toEqual([]);
  const pedido = vi.fn(async () => Response.json({ audio_base64: wav([7], 22050).toString("base64"), voice: "toth" }));
  vi.stubGlobal("fetch", pedido);
  const [escola, zaeon] = motoresDeVoz({ VOZ_URL: "http://voz:8005/", VOZ_RESERVA_URL: "http://motor:8004" });
  expect([...(await escola!.falar("Olá.", "toth", "pt")).pcm]).toEqual([7]);
  expect(pedido).toHaveBeenLastCalledWith("http://voz:8005/synthesize", expect.objectContaining({ method: "POST", body: JSON.stringify({ text: "Olá.", voice: "toth", lang: "pt" }) }));
  await zaeon!.falar("Olá.", "toth", "pt");
  expect(pedido).toHaveBeenLastCalledWith("http://motor:8004/synthesize", expect.objectContaining({ body: JSON.stringify({ text: "Olá.", voice: "natural-br" }) }));
  expect([escola!.fala("toth", "en"), zaeon!.fala("toth", "en"), escola!.fiel, zaeon!.fiel]).toEqual([true, false, true, false]);
});
it("resposta ruim do motor vira erro", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 503 })));
  await expect(motoresDeVoz({ VOZ_URL: "http://voz:8005" })[0]!.falar("Olá.", "isis", "pt")).rejects.toThrow("motor_http_503");
});
it("um motor que lê com outra voz não passa pela voz pedida", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ audio_base64: wav([7], 22050).toString("base64"), voice: "anubis" })));
  await expect(motoresDeVoz({ VOZ_URL: "http://voz:8005" })[0]!.falar("Olá.", "isis5d", "pt")).rejects.toThrow("motor_outra_voz");
});
