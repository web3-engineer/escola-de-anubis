/**
 * Contorno SVG da parte acesa da Lua num disco de raio `r` (caixa de 0 a 2r), a partir do ângulo de fase
 * (astronomy-engine `MoonPhase`: 0 = nova, 90 = quarto crescente, 180 = cheia, 270 = quarto minguante).
 * Vista do hemisfério sul: a crescente acende pela esquerda, a minguante pela direita.
 * Devolve `null` quando quase nada está aceso e `"cheia"` quando o disco está praticamente todo aceso.
 */
export function parteIluminada(angulo: number, r: number): string | "cheia" | null {
  const a = ((angulo % 360) + 360) % 360;
  const rad = (a * Math.PI) / 180;
  const fracao = (1 - Math.cos(rad)) / 2;
  if (fracao < 0.005) return null;
  if (fracao > 0.995) return "cheia";
  const crescendo = a < 180;
  const fina = a < 90 || a > 270; // menos da metade acesa: a borda curva para dentro do lado aceso
  const rx = Number((r * Math.abs(Math.cos(rad))).toFixed(1));
  // Semicírculo externo de cima para baixo, pelo lado aceso; depois a borda (meia elipse) de baixo para cima.
  const externo = crescendo ? 0 : 1;
  const borda = crescendo ? (fina ? 1 : 0) : fina ? 0 : 1;
  return `M${r} 0A${r} ${r} 0 0 ${externo} ${r} ${2 * r}A${rx} ${r} 0 0 ${borda} ${r} 0Z`;
}
