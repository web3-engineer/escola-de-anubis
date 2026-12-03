const GRAUS_POR_PESO = 6;

/** Inclinação da balança em graus: 0 a 3 declarações que "pesam" (fora disso, limita). O prato do coração desce. */
export function inclinacao(pesos: number): number {
  return Math.min(3, Math.max(0, Math.round(pesos))) * GRAUS_POR_PESO;
}

/** Equivalente em texto do desenho da balança. */
export function textoDaBalanca(pesos: number): string {
  switch (Math.min(3, Math.max(0, Math.round(pesos)))) {
    case 0: return "A balança ficou em equilíbrio.";
    case 1: return "Pesou uma declaração.";
    case 2: return "Pesaram duas declarações.";
    default: return "Pesaram três declarações.";
  }
}
