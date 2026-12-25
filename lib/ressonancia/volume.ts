/**
 * O volume da música da Terra, de 0 a 100. A cada 25 o som dobra, que é como o ouvido percebe "mais alto".
 * No iPhone a página não manda no volume: ele anda de 25 em 25, e cada degrau é uma cópia do arquivo (GANHOS).
 */
export const GANHOS = [1, 0.5, 0.25, 0.125, 0.0625] as const;
/** Atrás da voz que lê, a música cai dois degraus. */
export const ABAFADA = 0.25;

export const ganhoDe = (volume: number) => (volume <= 0 ? 0 : 2 ** ((Math.min(100, volume) - 100) / 25));
export const noDegrau = (volume: number) => Math.round(Math.min(100, Math.max(0, volume)) / 25) * 25;
export const degrauDe = (volume: number, abafada: boolean) => Math.min(GANHOS.length - 1, (100 - noDegrau(volume)) / 25 + (abafada ? 2 : 0));

const CHAVE = "anubis:volume-terra";
export function lerVolume(): number {
  try {
    const v = Number(localStorage.getItem(CHAVE) ?? 100);
    return v >= 0 && v <= 100 ? v : 100;
  } catch {
    return 100;
  }
}
export function gravarVolume(v: number) {
  try {
    localStorage.setItem(CHAVE, String(v));
  } catch {
    /* sem armazenamento: vale só agora */
  }
}
