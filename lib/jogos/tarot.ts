/** Onde ficam os arquivos do jogo em /public. Versão nova do jogo = pasta nova: o navegador guarda cada uma por um ano. */
export const PASTA_DO_JOGO = "/jogos/tarot/v1";

const CASAS = ["passado", "presente", "futuro"] as const;
export type Casa = (typeof CASAS)[number];
export const NOME_DA_CASA: Record<Casa, string> = { passado: "Passado", presente: "Presente", futuro: "Futuro" };

export type CartaDaTiragem = { posicao: Casa; n: number; invertida: boolean };

/** Lê o aviso "tarot:fim" do jogo ({ cartas: [{ posicao, n, invertida }] }). Se vier algo fora do combinado, devolve null. */
export function lerTiragem(detalhe: unknown): CartaDaTiragem[] | null {
  const cartas = (detalhe as { cartas?: unknown } | null | undefined)?.cartas;
  if (!Array.isArray(cartas) || cartas.length !== CASAS.length) return null;
  const lidas: CartaDaTiragem[] = [];
  for (const casa of CASAS) {
    const c = cartas.find((x) => x?.posicao === casa);
    if (!c || !Number.isInteger(c.n) || c.n < 0 || c.n > 21) return null;
    lidas.push({ posicao: casa, n: c.n, invertida: c.invertida === true });
  }
  return new Set(lidas.map((c) => c.n)).size === lidas.length ? lidas : null;
}
