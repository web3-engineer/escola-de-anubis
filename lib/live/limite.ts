/** Freio por pessoa, na memória do servidor: `vezes` a cada `janelaMs`. */
export function criarFreio(vezes: number, janelaMs: number) {
  const toques = new Map<string, number[]>();
  return (quem: string, agora = Date.now()): boolean => {
    const recentes = (toques.get(quem) ?? []).filter((t) => agora - t < janelaMs);
    if (recentes.length >= vezes) { toques.set(quem, recentes); return false; }
    recentes.push(agora);
    if (toques.size > 5000) toques.clear();
    toques.set(quem, recentes);
    return true;
  };
}
