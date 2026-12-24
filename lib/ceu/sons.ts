import { DURA } from "./desenho";
import { PARADA, RISCAR } from "./roteiro";
import type { Parada } from "./roteiroDoSelo";

/**
 * A partitura do céu: o que se ouve em cada instante em que a luz corre ou se encontra. Usa os mesmos tempos do desenho,
 * para o som e a faixa brilhante nunca se separarem.
 */
export type Som = {
  /** Segundos desde que se partiu para a cena. */
  em: number;
  /** `corrente`: a energia que passa pela linha; `estrela`: a luz alcançou uma; `alinha`: tudo se ligou. */
  tipo: "corrente" | "estrela" | "alinha";
  dura?: number;
  /** Grau da escala, de 0 para cima. */
  nota?: number;
  /** De que lado vem: -1 esquerda, 1 direita. */
  lado?: number;
  /** Qual trecho da figura acabou de se completar: dá o lado conforme o lugar da estrela na tela. */
  trecho?: number;
  forte?: boolean;
};
export type Soar = (som: Som) => void;

/** Começo e duração de cada gesto da luz, em segundos (ver viagem.ts). */
export const TEMPO = {
  risca: [1.3, 2.3],
  arcos: [2, 2],
  encontra: 3.8,
  abre: [2.2, 1.3],
  escolhe: [3.8, 1.5],
  anda: [2, 2.4],
  chega: 4.3,
  anel: { de: 1.6, passo: 0.13, dura: 1.5 },
  marca: { de: 2.6, passo: 0.25 },
  liga: [3.6, 1.7],
  fecha: 5.2,
} as const satisfies Record<string, number | readonly [number, number] | object>;

const ESPACO = 0.13;
const GRAUS = 9;
/** Em que fração do tempo um gesto suave (3v² − 2v³) chega a `y`. */
const quando = (y: number) => 0.5 - Math.sin(Math.asin(1 - 2 * Math.max(0, Math.min(1, y))) / 3);
const emOrdem = (s: Som[]) => s.sort((a, b) => a.em - b.em);
/** As notas perto demais da anterior se calam. */
function arejar(notas: Som[]) {
  let ultima = -1;
  return notas.filter((n) => n.em - ultima >= ESPACO && ((ultima = n.em), true));
}

/** `trechos` é quantas linhas tem a figura; `marcas`, quantos pontos da pessoa o Selo liga. */
export function sonsDaParada(p: Parada | "selo", trechos: number, marcas: number): Som[] {
  if (p === "selo") {
    const [de, dura] = TEMPO.liga;
    const { anel, marca } = TEMPO;
    return emOrdem([
      { em: anel.de, tipo: "corrente", dura: anel.passo * 11 + anel.dura },
      ...Array.from({ length: marcas }, (_, i): Som => ({ em: marca.de + i * marca.passo, tipo: "estrela", nota: i })),
      { em: de, tipo: "corrente", dura, forte: true },
      ...Array.from({ length: marcas }, (_, i): Som => ({ em: de + dura * quando((i + 1) / marcas) - 0.01, tipo: "estrela", nota: 4 + i })),
      { em: TEMPO.fecha + 0.1, tipo: "alinha", forte: true },
    ]);
  }
  if (p.tipo === "raio") {
    return [
      { em: TEMPO.abre[0], tipo: "corrente", dura: TEMPO.abre[1] },
      { em: TEMPO.escolhe[0], tipo: "corrente", dura: TEMPO.escolhe[1], forte: true },
      { em: TEMPO.escolhe[0] + TEMPO.escolhe[1], tipo: "alinha" },
    ];
  }
  if (p.tipo === "capitulo") {
    const [de, dura] = TEMPO.anda;
    const passos = p.n - 1;
    const notas = Array.from({ length: Math.max(0, passos - 1) }, (_, i): Som => ({ em: de + dura * quando((i + 1) / passos), tipo: "estrela", nota: i + 1 }));
    return emOrdem([...(passos ? [{ em: de, tipo: "corrente", dura } as Som] : []), ...arejar(notas), { em: TEMPO.chega, tipo: "alinha" }]);
  }
  const [de, dura] = TEMPO.risca;
  // A última estrela é o próprio fecho.
  const notas = Array.from({ length: Math.max(0, trechos - 1) }, (_, i): Som => {
    const k = (i + 1) / trechos;
    return { em: de + dura * quando(k), tipo: "estrela", nota: Math.round(k * GRAUS), trecho: i };
  });
  const risca: Som[] = [{ em: de, tipo: "corrente", dura }, ...arejar(notas)];
  if (p.tipo !== "nodo") return [...risca, { em: de + dura, tipo: "alinha" }];
  const [arco, corre] = TEMPO.arcos;
  return emOrdem([...risca, ...[-1, 1].map((lado): Som => ({ em: arco, tipo: "corrente", dura: corre, lado })), { em: TEMPO.encontra, tipo: "alinha", forte: true }]);
}

/** O céu do nascimento: `vezes` diz quando cada constelação em destaque começa a se riscar (0 a 1, ver desenho.ts). */
export function sonsDoNascimento(vezes: number[]): Som[] {
  const de = PARADA + RISCAR[0];
  const prontas = vezes.map((v) => de + (v + DURA) * RISCAR[1]).sort((a, b) => a - b);
  return emOrdem([
    { em: de, tipo: "corrente", dura: RISCAR[1], forte: true },
    ...arejar(prontas.map((em, i): Som => ({ em, tipo: "estrela", nota: i }))),
    { em: de + RISCAR[1], tipo: "alinha", forte: true },
  ]);
}

/** Os sons cujo instante passou entre dois quadros. */
export const entre = (sons: Som[], antes: number, agora: number) => sons.filter((s) => s.em > antes && s.em <= agora);
