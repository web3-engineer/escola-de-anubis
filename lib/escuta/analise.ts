/** Encontra o pico mais forte do áudio captado; ele pode vir do ambiente, não necessariamente da pedra. */
export function picoAudivel(espectro: Float32Array, amostragem: number, fft: number): { hz: number; intensidade: number } | null {
  const primeiro = Math.max(1, Math.ceil(100 * fft / amostragem));
  const ultimo = Math.min(espectro.length - 1, Math.floor(4000 * fft / amostragem));
  let melhor = -1;
  for (let i = primeiro; i <= ultimo; i++) {
    if (Number.isFinite(espectro[i]) && (melhor < 0 || espectro[i] > espectro[melhor])) melhor = i;
  }
  if (melhor < 0 || espectro[melhor] < -55) return null;
  return { hz: Math.round(melhor * amostragem / fft), intensidade: espectro[melhor] };
}
