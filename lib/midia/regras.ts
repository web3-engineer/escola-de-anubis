/** O que cabe numa publicação com vídeo ou áudio. Vale para a tela e para o servidor. */
export type TipoMidia = "video" | "audio";
export const REGRAS = {
  video: { segundos: 180, bytes: 700 * 1024 * 1024, duracao: "3 minutos", peso: "700 MB" },
  audio: { segundos: 20 * 60, bytes: 200 * 1024 * 1024, duracao: "20 minutos", peso: "200 MB" },
} as const satisfies Record<TipoMidia, { segundos: number; bytes: number; duracao: string; peso: string }>;

/** Cada pedaço enviado. Menor que o limite de 10 MB por pedido do servidor. */
export const PEDACO = 4 * 1024 * 1024;
/** Quantos traços tem o desenho do som. */
export const TRACOS = 56;

export type MidiaPronta = { id: string; tipo: TipoMidia; url: string; capa: string | null; duracao: number; proporcao: number | null; onda: number[] };
export type EstadoMidia = { estado: "subindo" | "preparando" | "falhou"; erro?: string } | { estado: "pronta"; midia: MidiaPronta };

export function tipoDoArquivo(a: { type: string; name: string }): "foto" | TipoMidia | null {
  if (a.type.startsWith("image/")) return "foto";
  if (a.type.startsWith("video/")) return "video";
  if (a.type.startsWith("audio/")) return "audio";
  // Alguns celulares mandam o arquivo sem dizer o tipo.
  const fim = a.name.toLowerCase().split(".").pop() ?? "";
  if (["jpg", "jpeg", "png", "webp", "heic", "heif"].includes(fim)) return "foto";
  if (["mp4", "mov", "m4v", "webm", "mkv", "3gp", "avi"].includes(fim)) return "video";
  if (["mp3", "m4a", "aac", "wav", "ogg", "opus", "flac", "amr", "caf"].includes(fim)) return "audio";
  return null;
}

/** 65 → "1:05"; 3700 → "1:01:40". */
export function relogio(segundos: number): string {
  const s = Math.max(0, Math.floor(Number.isFinite(segundos) ? segundos : 0));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${r}` : `${m}:${r}`;
}
