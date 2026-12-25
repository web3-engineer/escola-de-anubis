/**
 * A coreografia do baralho: onde fica cada uma das 22 cartas em cada passo. É só o que se vê.
 * O sorteio é do banco (tirarCartaDoDia) e não depende de nada daqui.
 */
export const TOTAL = 22;
export const PASSOS = ["corte", "cascata", "corte2", "cascata2", "leque"] as const;
export type Passo = "pronto" | (typeof PASSOS)[number] | "escolhida";

/** Quanto dura cada passo, em milissegundos, até começar o próximo. */
export const DURACAO: Record<(typeof PASSOS)[number], number> = { corte: 480, cascata: 900, corte2: 480, cascata2: 900, leque: 1050 };

/** x e y em fração da largura da carta. */
export type Lugar = { x: number; y: number; rotate: number; scale: number; opacity: number; atraso: number; z: number };

const MIUDO = 0.66;

export function lugar(i: number, passo: Passo, escolhida?: number): Lugar {
  const meio = i - (TOTAL - 1) / 2;
  // Empilhadas: cada carta um fio acima da outra, para o maço ter espessura.
  const pilha = { x: meio * 0.0022, y: -meio * 0.0026, rotate: 0, scale: 1, opacity: 1, atraso: 0, z: i };
  if (passo === "pronto") return pilha;
  const miuda = { ...pilha, scale: MIUDO };
  // Na segunda vez, o corte separa as pares das ímpares: o maço já está trançado.
  const lado = passo === "corte" ? (i < TOTAL / 2 ? -1 : 1) : i % 2 ? 1 : -1;
  if (passo === "corte" || passo === "corte2") return { ...miuda, x: lado * 0.36 + pilha.x, rotate: lado * 7 };
  if (passo === "cascata" || passo === "cascata2") return { ...miuda, atraso: i * 0.021 };
  // O leque: um arco com o centro bem abaixo da mesa.
  const a = (meio / (TOTAL - 1)) * 1.16;
  const leque = { ...pilha, x: Math.sin(a) * 0.84, y: 0.2 + (1 - Math.cos(a)) * 0.92, rotate: (a * 180) / Math.PI, scale: 0.42, atraso: i * 0.018 };
  if (passo === "leque") return leque;
  return i === escolhida ? { ...pilha, x: 0, y: 0, z: TOTAL } : { ...leque, opacity: 0, y: leque.y + 0.35, atraso: 0 };
}
