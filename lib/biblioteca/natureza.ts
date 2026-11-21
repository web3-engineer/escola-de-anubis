/** Natureza do conteúdo: ensina a separar história, pensamento, tradição, símbolo e prática. Ordem = ordem dos filtros. */
export const NATUREZAS = [
  { slug: "historico", rotulo: "HISTÓRICO", definicao: "Baseado em registros e estudos históricos." },
  { slug: "filosofico", rotulo: "FILOSÓFICO", definicao: "Conceitos e correntes de pensamento." },
  { slug: "tradicional", rotulo: "TRADICIONAL", definicao: "O que uma tradição específica ensina sobre si mesma." },
  { slug: "simbolico", rotulo: "SIMBÓLICO", definicao: "Interpretação de símbolos e arquétipos." },
  { slug: "pratico", rotulo: "PRÁTICO", definicao: "Exercício ou atividade de estudo." },
] as const;

export type Natureza = (typeof NATUREZAS)[number]["slug"];
export const ehNatureza = (s: string): s is Natureza => NATUREZAS.some((n) => n.slug === s);
export const rotuloNatureza = (n: Natureza) => NATUREZAS.find((x) => x.slug === n)!.rotulo;
export const definicaoNatureza = (n: Natureza) => NATUREZAS.find((x) => x.slug === n)!.definicao;
