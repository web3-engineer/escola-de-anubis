import { Mp3Encoder } from "@breezystack/lamejs";

function separar(pcm: Int16Array, lado: number): Int16Array {
  const s = new Int16Array(pcm.length / 2);
  for (let i = 0; i < s.length; i++) s[i] = pcm[2 * i + lado]!;
  return s;
}

/** Junta pedaços de PCM de 16 bits num MP3 contínuo (padrão 40 kbps: voz clara, ~300 KB por minuto). Estéreo vem intercalado. A cada segundo de som, dá a vez ao resto do site. */
export async function pcmParaMp3(pedacos: Int16Array[], taxa: number, kbps = 40, canais: 1 | 2 = 1): Promise<Uint8Array> {
  const enc = new Mp3Encoder(canais, taxa, kbps);
  const partes: Uint8Array[] = [];
  const BLOCO = 1152 * 8;
  for (const pcm of pedacos) {
    const lados = canais === 1 ? [pcm] : [0, 1].map((lado) => separar(pcm, lado));
    for (let i = 0; i < lados[0]!.length; i += BLOCO) {
      partes.push(enc.encodeBuffer(lados[0]!.subarray(i, i + BLOCO), lados[1]?.subarray(i, i + BLOCO)));
      if (partes.length % 5 === 0) await new Promise((r) => setImmediate(r));
    }
  }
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
