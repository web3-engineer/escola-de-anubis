import "server-only";
import { GoogleAuth } from "google-auth-library";
import { credenciaisVertex } from "./credenciais";
import { LEDA_EM_PAUSA } from "./servir";

/** Voz Leda (a mesma da Zaeon), Gemini-TTS no Vertex. Mesmo request de zaeon-os/lib/voice/gemini-tts.ts, devolvendo o PCM cru. */
const VOZ = "Leda";
const MODELO = process.env.GEMINI_TTS_MODEL || "gemini-2.5-flash-tts";

/** Conta recusada (faturamento desligado, permissão): só tenta de novo depois deste tempo. */
const PAUSA_MS = 10 * 60_000;

let auth: GoogleAuth | null = null;
let volta = 0;

export async function sintetizarPcm(texto: string, timeoutMs = 45_000): Promise<{ pcm: Int16Array; taxa: number }> {
  if (Date.now() < volta) throw new Error(LEDA_EM_PAUSA);
  const { project, client_email, private_key, location } = credenciaisVertex();
  if (!project || !client_email || !private_key) throw new Error("voz_sem_credenciais");
  auth ??= new GoogleAuth({ credentials: { client_email, private_key }, scopes: ["https://www.googleapis.com/auth/cloud-platform"] });
  const token = await auth.getAccessToken();
  if (!token) throw new Error("voz_sem_token");
  const host = location === "global" ? "aiplatform.googleapis.com" : `${location}-aiplatform.googleapis.com`;
  const url = `https://${host}/v1/projects/${project}/locations/${location}/publishers/google/models/${MODELO}:generateContent`;

  const controle = new AbortController();
  const timer = setTimeout(() => controle.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: texto }] }],
        generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOZ } } } },
      }),
      signal: controle.signal,
    });
    if (res.status === 401 || res.status === 403) volta = Date.now() + PAUSA_MS;
    if (!res.ok) throw new Error(`voz_http_${res.status}:${(await res.text().catch(() => "")).slice(0, 200)}`);
    const dados = (await res.json()) as { candidates?: { content?: { parts?: { inlineData?: { data?: string; mimeType?: string } }[] } }[] };
    const inline = dados.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData;
    if (!inline?.data) throw new Error("voz_sem_audio");
    const taxa = Number(/rate=(\d+)/i.exec(inline.mimeType ?? "")?.[1] ?? 24000);
    const buf = Buffer.from(inline.data, "base64");
    // PCM 16-bit little-endian; copia para um ArrayBuffer alinhado.
    const pcm = new Int16Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length - (buf.length % 2)));
    return { pcm, taxa };
  } finally {
    clearTimeout(timer);
  }
}
