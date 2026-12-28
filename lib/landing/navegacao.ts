/** Próxima parada sem pular o meio de conteúdos maiores que a tela. */
export function proximaParada(atual: number, altura: number, limite: number, pontos: number[], sentido: 1 | -1): number | null {
  const margem = 36;
  const passo = Math.max(180, altura * 0.88);
  const fim = Math.max(0, limite);
  const marcas = [0, ...pontos.map((p) => Math.max(0, Math.min(fim, p))), fim].sort((a, b) => a - b);
  if (sentido === 1) {
    if (atual >= fim - 2) return null;
    const proxima = marcas.find((p) => p > atual + margem) ?? fim;
    return Math.min(fim, proxima, atual + passo);
  }
  if (atual <= 2) return null;
  const anterior = marcas.filter((p) => p < atual - margem).at(-1) ?? 0;
  return Math.max(0, anterior, atual - passo);
}
