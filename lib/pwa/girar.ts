export type Tela = { width: number; height: number; orientation?: { lock?: (como: "any" | "portrait") => Promise<void> } };

/** Menor lado, em px de CSS, a partir do qual o aparelho é um tablet (o mesmo corte do Android). */
const TABLET = 600;

/**
 * O app instalado: no tablet a tela gira com o aparelho; no celular fica em pé. O manifesto já não prende a tela,
 * mas quem instalou antes guarda o cadastro antigo por um tempo; pedir aqui vale na hora.
 */
export function girarComoOAparelho(tela: Tela, instalado: boolean) {
  if (!instalado || !tela.orientation?.lock) return;
  const tablet = Math.min(tela.width, tela.height) >= TABLET;
  tela.orientation.lock(tablet ? "any" : "portrait").catch(() => {}); // computador e iPhone recusam: segue como está
}
