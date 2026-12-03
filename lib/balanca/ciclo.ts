import { listarDeclaracoes, type Declaracao } from "./declaracoes";

export const POR_PESAGEM = 3;
export const PESAGENS_POR_CICLO = 14;

/** Posição (0–13) da próxima pesagem dentro do ciclo das 42 declarações. */
export function posicaoDoCiclo(pesagensFeitas: number): number {
  if (!Number.isInteger(pesagensFeitas)) throw new RangeError(`pesagensFeitas inválido: ${pesagensFeitas}`);
  return ((pesagensFeitas % PESAGENS_POR_CICLO) + PESAGENS_POR_CICLO) % PESAGENS_POR_CICLO;
}

/** As 3 declarações da posição: 3·pos+1 a 3·pos+3. */
export function declaracoesDaPosicao(pos: number): Declaracao[] {
  if (!Number.isInteger(pos) || pos < 0 || pos >= PESAGENS_POR_CICLO) throw new RangeError(`posição fora do ciclo: ${pos}`);
  return listarDeclaracoes().slice(pos * POR_PESAGEM, pos * POR_PESAGEM + POR_PESAGEM);
}
