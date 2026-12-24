import { afterEach, expect, it, vi } from "vitest";
import { lerWav, motorDoServidor } from "./motor";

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
it("recusa o que não é WAV mono de 16 bits", () => {
  expect(() => lerWav(Buffer.from("nada disso aqui serve"))).toThrow("motor_sem_audio");
  expect(() => lerWav(wav([1, 2], 22050, 2))).toThrow("motor_sem_audio");
});
it("sem endereço não há motor; com endereço, pede a voz escolhida", async () => {
  expect(motorDoServidor({})).toBeUndefined();
  const pedido = vi.fn(async () => Response.json({ audio_base64: wav([7], 22050).toString("base64"), voice: "natural-br" }));
  vi.stubGlobal("fetch", pedido);
  const r = await motorDoServidor({ VOZ_MOTOR_URL: "http://motor:8004/" })!("Olá.");
  expect([...r.pcm]).toEqual([7]);
  expect(pedido).toHaveBeenCalledWith("http://motor:8004/synthesize", expect.objectContaining({ method: "POST", body: JSON.stringify({ text: "Olá.", voice: "natural-br" }) }));
});
it("resposta ruim do motor vira erro", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 503 })));
  await expect(motorDoServidor({ VOZ_MOTOR_URL: "http://motor:8004" })!("Olá.")).rejects.toThrow("motor_http_503");
});
