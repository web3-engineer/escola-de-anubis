/**
 * Junta o gesto de cortar o baralho (posição e tempo de cada toque) em uma "entropia" de texto para a RPC.
 * O sorteio é do banco; isto só entra na mistura. Com o mesmo gesto o resultado é o mesmo (hash FNV-1a).
 * Sem nenhum toque (botão "Cortar", por teclado), cai em bytes aleatórios do navegador.
 */
export function criarColetor(): { registrar(x: number, y: number, t: number): void; resultado(): string } {
  let hash = 2166136261;
  let pontos = 0;
  const misturar = (v: number) => {
    hash = Math.imul(hash ^ (Math.round(v) | 0), 16777619) >>> 0;
  };
  return {
    registrar(x, y, t) {
      misturar(x * 100);
      misturar(y * 100);
      misturar(t * 10);
      pontos += 1;
    },
    resultado() {
      if (pontos > 0) return `g${pontos}-${hash.toString(16)}`;
      const bytes = globalThis.crypto.getRandomValues(new Uint32Array(2));
      return `r-${bytes[0]!.toString(16)}${bytes[1]!.toString(16)}`;
    },
  };
}
