/** A voz do nosso servidor: o motor de fala que já roda ao lado do site. Entra quando a Leda não responde. */
type Fala = { pcm: Int16Array; taxa: number };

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

/** Sem VOZ_MOTOR_URL não há motor (no computador de quem desenvolve, por exemplo). */
export function motorDoServidor(env: Record<string, string | undefined> = process.env): ((texto: string) => Promise<Fala>) | undefined {
  const base = env.VOZ_MOTOR_URL?.replace(/\/+$/, "");
  if (!base) return undefined;
  const voice = env.VOZ_MOTOR_VOZ || "natural-br";
  return async (text) => {
    const res = await fetch(`${base}/synthesize`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, voice }), signal: AbortSignal.timeout(50_000) });
    if (!res.ok) throw new Error(`motor_http_${res.status}`);
    const { audio_base64 } = (await res.json()) as { audio_base64?: string };
    return lerWav(Buffer.from(audio_base64 ?? "", "base64"));
  };
}
