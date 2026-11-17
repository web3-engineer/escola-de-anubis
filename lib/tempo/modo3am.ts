/** Modo 3AM: entre 0h e 4h59 no relógio do aparelho. */
export function ehModo3am(data: Date): boolean {
  return data.getHours() < 5;
}
