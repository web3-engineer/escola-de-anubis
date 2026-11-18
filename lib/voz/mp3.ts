import { Mp3Encoder } from "@breezystack/lamejs";

/** Junta pedaços de PCM 16-bit mono num MP3 contínuo (padrão 40 kbps: voz clara, ~300 KB por minuto). */
export function pcmParaMp3(pedacos: Int16Array[], taxa: number, kbps = 40): Uint8Array {
  const enc = new Mp3Encoder(1, taxa, kbps);
  const partes: Uint8Array[] = [];
  const BLOCO = 1152 * 8;
  for (const pcm of pedacos) for (let i = 0; i < pcm.length; i += BLOCO) partes.push(enc.encodeBuffer(pcm.subarray(i, i + BLOCO)));
  partes.push(enc.flush());
  const total = partes.reduce((n, p) => n + p.length, 0);
  const saida = new Uint8Array(total);
  let pos = 0;
  for (const p of partes) {
    saida.set(p, pos);
    pos += p.length;
  }
  return saida;
}
