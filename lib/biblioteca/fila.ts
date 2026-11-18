/** Ordem de leitura da narração dentro de um capítulo. */
export function proximaAncora(ancoras: string[], atual: string): string | null {
  const i = ancoras.indexOf(atual);
  return i >= 0 && i + 1 < ancoras.length ? ancoras[i + 1]! : null;
}

export const VELOCIDADES = [1, 1.25, 1.5] as const;
