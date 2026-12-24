import type { VozId } from "./vozes";

type Fala = { pcm: Int16Array; taxa: number };
export type Motor = {
  nome: string;
  /** A fala sai na voz pedida (e pode ficar guardada), ou é só uma substituta? */
  fiel: boolean;
  fala: (voz: VozId, idioma: string) => boolean;
  falar: (texto: string, voz: VozId, idioma: string) => Promise<Fala>;
};

/** Som de um WAV mono de 16 bits. Os blocos que não são formato nem som são pulados. */
export function lerWav(b: Buffer): Fala {
  let taxa = 0;
  if (b.length > 12 && b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WAVE")
    for (let i = 12; i + 8 <= b.length; ) {
      const nome = b.toString("latin1", i, i + 4);
      const tamanho = b.readUInt32LE(i + 4);
      const inicio = i + 8;
      if (nome === "fmt ") {
        if (b.readUInt16LE(inicio + 2) !== 1 || b.readUInt16LE(inicio + 14) !== 16) break;
        taxa = b.readUInt32LE(inicio + 4);
      } else if (nome === "data" && taxa) {
        const fim = Math.min(b.length, inicio + tamanho);
        const bytes = new Uint8Array(b.subarray(inicio, fim - ((fim - inicio) % 2)));
        if (bytes.length) return { pcm: new Int16Array(bytes.buffer), taxa };
        break;
      }
      i = inicio + tamanho + (tamanho % 2);
    }
  throw new Error("motor_sem_audio");
}

async function pedir(base: string, corpo: object): Promise<Fala> {
  const res = await fetch(`${base.replace(/\/+$/, "")}/synthesize`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo), signal: AbortSignal.timeout(90_000) });
  if (!res.ok) throw new Error(`motor_http_${res.status}`);
  const { audio_base64 } = (await res.json()) as { audio_base64?: string };
  return lerWav(Buffer.from(audio_base64 ?? "", "base64"));
}

/** O motor da Escola (VOZ_URL) e, se ele cair, o da Zaeon, que mora no mesmo servidor e só fala português (VOZ_RESERVA_URL). */
export function motoresDeVoz(env: Record<string, string | undefined> = process.env): Motor[] {
  const { VOZ_URL: escola, VOZ_RESERVA_URL: zaeon } = env;
  return [
    ...(escola ? [{ nome: "motor da Escola:", fiel: true, fala: () => true, falar: (text: string, voice: VozId, lang: string) => pedir(escola, { text, voice, lang }) }] : []),
    ...(zaeon ? [{ nome: "motor da Zaeon:", fiel: false, fala: (_: VozId, idioma: string) => idioma === "pt", falar: (text: string) => pedir(zaeon, { text, voice: "natural-br" }) }] : []),
  ];
}
