const NUMERAIS = ["0", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX", "XXI"];

/** Numeral romano dos Arcanos Maiores: 0 (o Louco) a XXI (o Mundo). */
export function romano(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 21) throw new Error(`Arcano fora do baralho: ${n}`);
  return NUMERAIS[n]!;
}
